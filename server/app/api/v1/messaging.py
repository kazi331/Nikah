from typing import Dict

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, status
from sqlalchemy import or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import decode_access_token, get_current_user
from app.models.models import BiodataProfile, Conversation, Message, User
from app.schemas.schemas import ChatMessageResponse, ConversationResponse, MessageCreateSchema
from app.services.privacy import format_relative_time

router = APIRouter(tags=["Messaging"])


class ConnectionManager:
    def __init__(self) -> None:
        self.active: Dict[str, list[WebSocket]] = {}

    async def connect(self, user_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active.setdefault(user_id, []).append(websocket)

    def disconnect(self, user_id: str, websocket: WebSocket) -> None:
        sockets = self.active.get(user_id, [])
        if websocket in sockets:
            sockets.remove(websocket)

    async def send_to_user(self, user_id: str, payload: dict) -> None:
        for ws in list(self.active.get(user_id, [])):
            try:
                await ws.send_json(payload)
            except Exception:
                self.disconnect(user_id, ws)


ws_manager = ConnectionManager()


@router.post("/conversations/for-profile/{profile_id}", response_model=ConversationResponse)
async def ensure_conversation_for_profile(
    profile_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    target_res = await db.execute(select(BiodataProfile).where(BiodataProfile.id == profile_id))
    target_bio = target_res.scalar_one_or_none()
    if not target_bio:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")

    user_a, user_b = sorted([current_user.id, target_bio.user_id])
    conv_res = await db.execute(
        select(Conversation)
        .options(selectinload(Conversation.messages))
        .where(Conversation.user_a_id == user_a, Conversation.user_b_id == user_b)
    )
    conv = conv_res.scalar_one_or_none()
    if not conv:
        conv = Conversation(user_a_id=user_a, user_b_id=user_b, guardian_included=True)
        db.add(conv)
        await db.commit()
        await db.refresh(conv)
        conv.messages = []

    return ConversationResponse(
        id=conv.id,
        profileId=profile_id,
        guardianIncluded=conv.guardian_included,
        unreadCount=sum(1 for m in conv.messages if m.sender_user_id != current_user.id and not m.is_read),
        lastUpdated=format_relative_time(conv.updated_at),
        messages=[
            ChatMessageResponse(
                id=m.id,
                sender="me" if m.sender_user_id == current_user.id else "them",
                text=m.body,
                timestamp=m.created_at.strftime("%I:%M %p").lstrip("0"),
                read=m.is_read,
            )
            for m in conv.messages
        ],
    )


@router.post("/conversations/{conversation_id}/messages", response_model=ChatMessageResponse)
async def send_message(
    conversation_id: str,
    payload: MessageCreateSchema,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    conv_res = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            or_(
                Conversation.user_a_id == current_user.id,
                Conversation.user_b_id == current_user.id,
            ),
        )
    )
    conv = conv_res.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")

    msg = Message(
        conversation_id=conv.id,
        sender_user_id=current_user.id,
        body=payload.text.strip(),
        is_read=False,
    )
    db.add(msg)
    await db.commit()
    await db.refresh(msg)

    recipient_id = conv.user_b_id if conv.user_a_id == current_user.id else conv.user_a_id
    formatted_time = msg.created_at.strftime("%I:%M %p").lstrip("0")

    await ws_manager.send_to_user(
        recipient_id,
        {
            "type": "new_message",
            "conversationId": conv.id,
            "message": {
                "id": msg.id,
                "sender": "them",
                "text": msg.body,
                "timestamp": formatted_time,
                "read": False,
            },
        },
    )

    return ChatMessageResponse(
        id=msg.id,
        sender="me",
        text=msg.body,
        timestamp=formatted_time,
        read=True,
    )


@router.post("/conversations/{conversation_id}/read")
async def mark_conversation_read(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await db.execute(
        update(Message)
        .where(
            Message.conversation_id == conversation_id,
            Message.sender_user_id != current_user.id,
            Message.is_read.is_(False),
        )
        .values(is_read=True)
    )
    await db.commit()
    return {"ok": True}


@router.websocket("/ws/messages")
async def messages_websocket(websocket: WebSocket, token: str):
    try:
        payload = decode_access_token(token)
        user_id = payload["sub"]
    except Exception:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    await ws_manager.connect(user_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(user_id, websocket)
