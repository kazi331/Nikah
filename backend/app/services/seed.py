"""Idempotent PostgreSQL seed script for the NIKAH FastAPI backend.

Run with:
    python -m app.services.seed
"""

import asyncio
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models.models import (
    BiodataProfile,
    Conversation,
    Interest,
    Message,
    Notification,
    Shortlist,
    User,
)

ASSETS = {
    "rafiqur": "/src/assets/images/profile_rafiqur_1795326699420.jpg",
    "nusrat": "/src/assets/images/profile_nusrat_1795326698486.jpg",
    "tasnim": "/src/assets/images/profile_tasnim_1795326698043.jpg",
    "farhan": "/src/assets/images/profile_farhan_1795326698542.jpg",
    "tahmina": "/src/assets/images/profile_tahmina_1795326698198.jpg",
    "tariq": "/src/assets/images/profile_tariq_1795326698978.jpg",
}


async def seed_database() -> None:
    now = datetime.now(timezone.utc)

    async with AsyncSessionLocal() as db:
        existing = await db.execute(select(User).where(User.phone == "+8801711220489"))
        if existing.scalar_one_or_none():
            print("NIKAH database already seeded — skipping.")
            return

        # 1. Primary Demo Member — Rafiqur Rahman
        rafiqur_user = User(
            id="usr-rafiqur",
            phone="+8801711220489",
            onboarding_completed=True,
            profile_visibility="visible",
            photo_privacy="everyone",
            contact_privacy="accepted_only",
            discoverable_in_search=True,
            show_guardian_contact_first=True,
            phone_verified_at=now - timedelta(days=10),
            biodata_reviewed_at=now - timedelta(days=3),
            identity_verified_at=now - timedelta(days=5),
        )
        rafiqur_bio = BiodataProfile(
            id="bd-rafiqur",
            user_id=rafiqur_user.id,
            code="NKH-1001",
            managed_by="myself",
            guardian_relation=None,
            gender="groom",
            name={"en": "Rafiqur Rahman", "bn": "রফিকুর রহমান"},
            privacy_display_name={"en": "Rafiqur R.", "bn": "রফিকুর র."},
            date_of_birth="1997-04-12",
            age=29,
            height_cm=175,
            blood_group="B+",
            marital_status="unmarried",
            religion="islam",
            division="dhaka",
            district="dhaka",
            upazila="Dhanmondi",
            hometown={"en": "Dhaka", "bn": "ঢাকা"},
            current_location={"en": "Dhaka, Bangladesh", "bn": "ঢাকা, বাংলাদেশ"},
            photos=[ASSETS["rafiqur"]],
            about={
                "en": "Calm, dependable, and family-oriented banking professional from Dhaka looking for a lifelong companion built on trust and kindness.",
                "bn": "ঢাকার শান্ত ও পরিবারমুখী ব্যাংক কর্মকর্তা; বিশ্বাস ও আন্তরিকতার ভিত্তিতে সুন্দর দাম্পত্য জীবন গড়তে আগ্রহী।",
            },
            education_level="masters",
            education_degree={"en": "MBA in Finance", "bn": "ফিন্যান্সে এমবিএ"},
            institution={"en": "IBA, University of Dhaka", "bn": "আইবিএ, ঢাকা বিশ্ববিদ্যালয়"},
            education_details={
                "en": "BBA & MBA in Finance from IBA, University of Dhaka.",
                "bn": "ঢাকা বিশ্ববিদ্যালয়ের আইবিএ থেকে বিবিএ ও এমবিএ সম্পন্ন।",
            },
            ssc_year="2013",
            hsc_year="2015",
            profession_category="banking",
            profession_title={"en": "Senior Relationship Manager", "bn": "জ্যেষ্ঠ রিলেশনশিপ ম্যানেজার"},
            organization={"en": "City Bank PLC, Dhaka", "bn": "সিটি ব্যাংক পিএলসি, ঢাকা"},
            career_details={
                "en": "Senior Relationship Manager in corporate banking in Dhaka.",
                "bn": "ঢাকায় কর্পোরেট ব্যাংকিংয়ে কর্মরত।",
            },
            family_type={"en": "Close-knit family", "bn": "সুসংগঠিত পরিবার"},
            father_occupation={"en": "Retired Government Engineer", "bn": "অবসরপ্রাপ্ত সরকারি প্রকৌশলী"},
            mother_occupation={"en": "Homemaker", "bn": "গৃহিণী"},
            siblings_summary={
                "en": "1 younger sister (Studying Architecture)",
                "bn": "১ ছোট বোন (স্থাপত্যে অধ্যয়নরত)",
            },
            family_background={
                "en": "Close-knit, warm, and well-educated family residing in Dhanmondi, Dhaka.",
                "bn": "ঢাকার ধানমন্ডিতে বসবাসরত শিক্ষিত ও আন্তরিক পরিবার।",
            },
            guardian_name={"en": "Md. Habibur Rahman", "bn": "মো. হাবিবুর রহমান"},
            guardian_phone="+880 1711 220 489",
            religious_practice_level="practicing",
            prayer_habit={
                "en": "Regular five daily prayers & Jumuah",
                "bn": "নিয়মিত পাঁচ ওয়াক্ত নামাজ ও জুমআ",
            },
            religious_practices={
                "en": "Committed to halal earnings, patience, and family kindness.",
                "bn": "হালাল উপার্জন, ধৈর্য ও পারিবারিক আন্তরিকতায় বিশ্বাসী।",
            },
            lifestyle={
                "en": "Enjoys morning walks at Rabindra Sarobar, reading, and family dinners.",
                "bn": "রবীন্দ্র সরোবরে প্রাতঃভ্রমণ, বই পড়া ও পরিবারের সাথে সময় কাটাতে পছন্দ করেন।",
            },
            dietary_preference={"en": "Halal home-cooked food", "bn": "হালাল ঘরোয়া খাবার"},
            smoking_habit={"en": "Non-smoker", "bn": "অধূমপায়ী"},
            partner_age_min=23,
            partner_age_max=28,
            partner_height_range="5' 2\" – 5' 7\"",
            partner_location_pref="Dhaka or anywhere in Bangladesh",
            partner_expectations={
                "en": "Looking for a warm, educated, and practicing life partner who values mutual respect and family harmony.",
                "bn": "শিক্ষিত, বিনয়ী ও দ্বীনদার জীবনসঙ্গী খুঁজছি যিনি পারস্পরিক সম্মান ও পারিবারিক সম্প্রীতিকে গুরুত্ব দেন।",
            },
            created_at=now - timedelta(days=10),
        )

        # 2. Seeded Discoverable Profiles
        seeded_members = [
            (
                User(
                    id="usr-1042",
                    phone="+8801711001084",
                    onboarding_completed=True,
                    photo_privacy="everyone",
                    contact_privacy="accepted_only",
                    phone_verified_at=now - timedelta(days=4),
                    biodata_reviewed_at=now - timedelta(days=4),
                    identity_verified_at=now - timedelta(days=4),
                ),
                BiodataProfile(
                    id="bd-1042",
                    user_id="usr-1042",
                    code="NKH-1042",
                    managed_by="someone_else",
                    guardian_relation="father",
                    gender="bride",
                    name={"en": "Nusrat Ahmed", "bn": "নুসরাত আহমেদ"},
                    privacy_display_name={"en": "Nusrat A.", "bn": "নুসরাত আ."},
                    date_of_birth="1999-08-14",
                    age=26,
                    height_cm=162,
                    blood_group="B+",
                    marital_status="unmarried",
                    religion="islam",
                    division="dhaka",
                    district="dhaka",
                    upazila="Dhanmondi",
                    hometown={"en": "Cumilla", "bn": "কুমিল্লা"},
                    current_location={"en": "Dhaka, Bangladesh", "bn": "ঢাকা, বাংলাদেশ"},
                    photos=[ASSETS["nusrat"]],
                    about={
                        "en": "A kind, simple, and family-oriented person who values honesty, mutual respect, and quiet evenings with loved ones. I enjoy literature, home cooking, and mentoring my students.",
                        "bn": "সাদাসিধে, আন্তরিক ও পরিবারমুখী মানুষ; সততা ও পারস্পরিক শ্রদ্ধাকে সবচেয়ে বেশি গুরুত্ব দিই। সাহিত্যপাঠ, ঘরোয়া রান্না ও শিক্ষার্থীদের পড়াশোনায় দিকনির্দেশনা দিতে ভালো লাগে।",
                    },
                    education_level="masters",
                    education_degree={
                        "en": "Masters in English Literature",
                        "bn": "ইংরেজি সাহিত্যে স্নাতকোত্তর (মাস্টার্স)",
                    },
                    institution={"en": "University of Dhaka", "bn": "ঢাকা বিশ্ববিদ্যালয়"},
                    education_details={
                        "en": "SSC (2015, Viqarunnisa Noon School), HSC (2017, Holy Cross College), BA Honours & MA in English Literature from University of Dhaka.",
                        "bn": "এসএসসি (২০১৫, ভিকারুননিসা নূন স্কুল), এইচএসসি (২০১৭, হলিক্রস কলেজ), ঢাকা বিশ্ববিদ্যালয় থেকে ইংরেজি সাহিত্যে অনার্স ও মাস্টার্স।",
                    },
                    ssc_year="2015",
                    hsc_year="2017",
                    profession_category="education",
                    profession_title={"en": "Lecturer", "bn": "প্রভাষক"},
                    organization={
                        "en": "East West University, Dhaka",
                        "bn": "ইস্ট ওয়েস্ট বিশ্ববিদ্যালয়, ঢাকা",
                    },
                    career_details={
                        "en": "Lecturer in English Literature for the past 2.5 years. Flexible and balanced academic schedule with strong priority for family harmony.",
                        "bn": "গত আড়াই বছর ধরে ইংরেজি সাহিত্যের প্রভাষক হিসেবে কর্মরত। পারিবারিক ভারসাম্য বজায় রেখে শান্তিপূর্ণ কর্মজীবন পছন্দ করি।",
                    },
                    family_type={"en": "Small, close-knit nuclear family", "bn": "সুসংগঠিত একক পরিবার"},
                    father_occupation={
                        "en": "Retired Senior Bank Executive",
                        "bn": "অবসরপ্রাপ্ত জ্যেষ্ঠ ব্যাংক কর্মকর্তা",
                    },
                    mother_occupation={"en": "Homemaker", "bn": "গৃহিণী"},
                    siblings_summary={
                        "en": "1 elder brother (Civil Engineer, married)",
                        "bn": "১ বড় ভাই (সিভিল ইঞ্জিনিয়ার, বিবাহিত)",
                    },
                    family_background={
                        "en": "Middle-class, respectable and well-educated family settled in Dhanmondi, Dhaka for over twenty years. Ancestral home in Cumilla Sadar.",
                        "bn": "গত বিশ বছরেরও বেশি সময় ধরে ঢাকার ধানমন্ডিতে বসবাসরত শিক্ষিত ও সম্ভ্রান্ত মধ্যবিত্ত পরিবার। পৈতৃক নিবাস কুমিল্লা সদর।",
                    },
                    guardian_name={
                        "en": "Md. Shamsul Ahmed (Father)",
                        "bn": "মো. শামসুল আহমেদ (বাবা)",
                    },
                    guardian_phone="+880 1711-001084",
                    religious_practice_level="practicing",
                    prayer_habit={
                        "en": "Regular five daily prayers & Ramadan fasting",
                        "bn": "নিয়মিত পাঁচ ওয়াক্ত নামাজ ও রোজা পালন",
                    },
                    religious_practices={
                        "en": "Maintains modest dress and observes core Islamic obligations peacefully. Values warmth, kindness, and spiritual growth together.",
                        "bn": "শালীন পোশাক ও ধর্মীয় অনুশাসন আন্তরিকভাবে মেনে চলেন। কোমলতা, সদাচরণ ও একসাথে দ্বীনের পথে এগিয়ে চলায় বিশ্বাসী।",
                    },
                    lifestyle={
                        "en": "Calm, home-centered lifestyle. Enjoys reading classic Bangla and English fiction, gardening on the balcony, and weekend family visits.",
                        "bn": "শান্ত ও ঘরমুখী জীবনযাপন। বাংলা ও ইংরেজি সাহিত্য পড়া, বারান্দায় গাছের যত্ন নেওয়া এবং ছুটির দিনে পরিবারের সাথে সময় কাটাতে পছন্দ করেন।",
                    },
                    dietary_preference={
                        "en": "Halal, home-cooked Bangladeshi meals",
                        "bn": "হালাল ও ঘরোয়া খাবার",
                    },
                    smoking_habit={"en": "Non-smoker", "bn": "অধূমপায়ী"},
                    partner_age_min=28,
                    partner_age_max=34,
                    partner_height_range="5' 7\" – 6' 1\"",
                    partner_location_pref="Dhaka, Bangladesh",
                    partner_expectations={
                        "en": "Looking for an educated, calm, and practicing groom from a respectful family who values open communication, empathy, and mutual support.",
                        "bn": "একজন শিক্ষিত, শান্ত স্বভাবের ও দ্বীনদার পাত্র খুঁজছি, যিনি সম্ভ্রান্ত পরিবারের সন্তান এবং পারস্পরিক বোঝাপড়া ও সম্মানকে গুরুত্ব দেন।",
                    },
                    match_category="today",
                    created_at=now - timedelta(days=4),
                ),
            ),
            (
                User(
                    id="usr-1089",
                    phone="+8801819001032",
                    onboarding_completed=True,
                    photo_privacy="everyone",
                    contact_privacy="guardian_only",
                    phone_verified_at=now - timedelta(days=2),
                    biodata_reviewed_at=now - timedelta(days=2),
                    identity_verified_at=now - timedelta(days=2),
                ),
                BiodataProfile(
                    id="bd-1089",
                    user_id="usr-1089",
                    code="NKH-1089",
                    managed_by="someone_else",
                    guardian_relation="mother",
                    gender="bride",
                    name={"en": "Dr. Tasnim Chowdhury", "bn": "ডা. তাসনিম চৌধুরী"},
                    privacy_display_name={"en": "Dr. Tasnim C.", "bn": "ডা. তাসনিম চৌ."},
                    date_of_birth="2000-11-22",
                    age=25,
                    height_cm=160,
                    blood_group="O+",
                    marital_status="unmarried",
                    religion="islam",
                    division="sylhet",
                    district="sylhet",
                    upazila="Sylhet Sadar",
                    hometown={"en": "Sylhet", "bn": "সিলেট"},
                    current_location={"en": "Sylhet & Dhaka", "bn": "সিলেট ও ঢাকা"},
                    photos=[ASSETS["tasnim"]],
                    about={
                        "en": "A compassionate medical doctor currently preparing for FCPS in Medicine. Grounded in family values, warm-hearted, and appreciates quiet simplicity.",
                        "bn": "মানবিক ও দায়িত্বশীল চিকিৎসক, বর্তমানে মেডিসিনে এফসিপিএস প্রস্তুতি নিচ্ছেন। পারিবারিক বন্ধন ও সহজ-সরল জীবনযাপনে বিশ্বাসী।",
                    },
                    education_level="mbbs",
                    education_degree={"en": "MBBS", "bn": "এমবিবিএস"},
                    institution={
                        "en": "Sylhet MAG Osmani Medical College",
                        "bn": "সিলেট এমএজি ওসমানী মেডিকেল কলেজ",
                    },
                    education_details={
                        "en": "Completed MBBS with honours marks in Community Medicine. Currently pursuing postgraduate training in Dhaka.",
                        "bn": "ওসমানী মেডিকেল কলেজ থেকে কৃতিত্বের সাথে এমবিবিএস সম্পন্ন করে বর্তমানে ঢাকায় উচ্চতর প্রশিক্ষণ নিচ্ছেন।",
                    },
                    profession_category="medical",
                    profession_title={"en": "Medical Officer", "bn": "মেডিকেল অফিসার"},
                    organization={
                        "en": "Square Hospital (Training)",
                        "bn": "স্কয়ার হাসপাতাল (প্রশিক্ষণরত)",
                    },
                    career_details={
                        "en": "Dedicated to clinical medicine while valuing a balanced home life supported by family understanding.",
                        "bn": "চিকিৎসাসেবায় নিবেদিত এবং পরিবারের পারস্পরিক সহযোগিতায় সুশৃঙ্খল জীবনযাপনে আগ্রহী।",
                    },
                    family_type={"en": "Warm extended-rooted family", "bn": "ঐতিহ্যবাহী ও আন্তরিক পরিবার"},
                    father_occupation={
                        "en": "Tea Estate Senior Manager",
                        "bn": "চা বাগানের জ্যেষ্ঠ ব্যবস্থাপক",
                    },
                    mother_occupation={"en": "School Principal", "bn": "বিদ্যালয়ের অধ্যক্ষ"},
                    siblings_summary={
                        "en": "1 younger brother (Studying CSE at BUET)",
                        "bn": "১ ছোট ভাই (বুয়েটে সিএসই অধ্যয়নরত)",
                    },
                    family_background={
                        "en": "Well-respected Sylheti family valuing education, hospitality, and Islamic manners. Own residence in Amberkhana, Sylhet and Uttara, Dhaka.",
                        "bn": "শিক্ষা, আতিথেয়তা ও ধর্মীয় শালীনতায় বিশ্বাসী সম্ভ্রান্ত সিলেটি পরিবার। সিলেটের আম্বরখানা ও ঢাকার উত্তরায় নিজস্ব বাসস্থান রয়েছে।",
                    },
                    guardian_name={
                        "en": "Mrs. Rashida Chowdhury (Mother)",
                        "bn": "মিসেস রাশিদা চৌধুরী (মা)",
                    },
                    guardian_phone="+880 1819-001032",
                    religious_practice_level="practicing",
                    prayer_habit={
                        "en": "Regular five daily prayers & Quran recitation",
                        "bn": "নিয়মিত পাঁচ ওয়াক্ত নামাজ ও কুরআন তিলাওয়াত",
                    },
                    religious_practices={
                        "en": "Observes hijab gracefully and strives to keep halal earnings and sincerity at the heart of family life.",
                        "bn": "শালীন হিজাব পালন করেন এবং হালাল উপার্জন ও আন্তরিকতাকে পারিবারিক জীবনের মূল ভিত্তি মনে করেন।",
                    },
                    lifestyle={
                        "en": "Minimalist, tidy, loves tea conversations with elders, nature walks, and reading biographies.",
                        "bn": "পরিপাটি জীবনযাপন, বড়দের সাথে চায়ের আড্ডা, প্রকৃতির সান্নিধ্য ও জীবনীগ্রন্থ পাঠে আগ্রহী।",
                    },
                    dietary_preference={"en": "Strictly halal", "bn": "সম্পূর্ণ হালাল খাবার"},
                    smoking_habit={"en": "Non-smoker", "bn": "অধূমপায়ী"},
                    partner_age_min=27,
                    partner_age_max=33,
                    partner_height_range="5' 6\" – 6' 0\"",
                    partner_location_pref="Sylhet or Dhaka",
                    partner_expectations={
                        "en": "Seeking a doctor, engineer, or established professional with strong character, gentle temperament, and genuine respect for elders.",
                        "bn": "সুচরিত্র, বিনয়ী ও প্রতিষ্ঠিত (চিকিৎসক, প্রকৌশলী বা সম্মানজনক পেশাজীবী) পাত্র প্রত্যাশা করছি যিনি বড়দের প্রতি শ্রদ্ধাশীল।",
                    },
                    match_category="today",
                    created_at=now - timedelta(days=2),
                ),
            ),
            (
                User(
                    id="usr-1124",
                    phone="+8801715001161",
                    onboarding_completed=True,
                    photo_privacy="verified_only",
                    contact_privacy="accepted_only",
                    phone_verified_at=now - timedelta(days=9),
                    biodata_reviewed_at=now - timedelta(days=9),
                    identity_verified_at=now - timedelta(days=9),
                ),
                BiodataProfile(
                    id="bd-1124",
                    user_id="usr-1124",
                    code="NKH-1124",
                    managed_by="myself",
                    guardian_relation=None,
                    gender="bride",
                    name={"en": "Tahmina Sultana", "bn": "তাহমিনা সুলতানা"},
                    privacy_display_name={"en": "Tahmina S.", "bn": "তাহমিনা সু."},
                    date_of_birth="1999-03-09",
                    age=27,
                    height_cm=164,
                    blood_group="A+",
                    marital_status="unmarried",
                    religion="islam",
                    division="chattogram",
                    district="chattogram",
                    upazila="Panchlaish",
                    hometown={"en": "Chattogram", "bn": "চট্টগ্রাম"},
                    current_location={"en": "Chattogram, Bangladesh", "bn": "চট্টগ্রাম, বাংলাদেশ"},
                    photos=[ASSETS["tahmina"]],
                    about={
                        "en": "Thoughtful architect and heritage craft admirer from Chattogram. I believe marriage is a partnership built on patience, laughter, and shared responsibility.",
                        "bn": "চট্টগ্রামের একজন স্থপতি ও ঐতিহ্যবাহী তাঁতশিল্পের অনুরাগী। ধৈর্য, আন্তরিকতা এবং পারস্পরিক দায়িত্ববোধেই সুখী দাম্পত্য গড়ে ওঠে বলে বিশ্বাস করি।",
                    },
                    education_level="honours",
                    education_degree={"en": "B.Arch (Architecture)", "bn": "বি.আর্ক (স্থাপত্য)"},
                    institution={"en": "CUET (Chattogram)", "bn": "চুয়েট (চট্টগ্রাম)"},
                    education_details={
                        "en": "Graduated in Architecture from CUET. Passionate about sustainable residential design.",
                        "bn": "চুয়েট থেকে স্থাপত্যবিদ্যায় স্নাতক। পরিবেশবান্ধব আবাসিক নকশায় আগ্রহী।",
                    },
                    profession_category="engineering",
                    profession_title={"en": "Senior Architect", "bn": "জ্যেষ্ঠ স্থপতি"},
                    organization={"en": "Vitti Design Studio", "bn": "ভিত্তি ডিজাইন স্টুডিও"},
                    career_details={
                        "en": "Leads residential interior and courtyard architecture projects in Chattogram and Dhaka.",
                        "bn": "চট্টগ্রাম ও ঢাকায় আবাসিক স্থাপত্য ও অন্দরসজ্জার প্রকল্প পরিচালনা করছেন।",
                    },
                    family_type={"en": "Respectable, close family", "bn": "সম্ভ্রান্ত ও আন্তরিক পরিবার"},
                    father_occupation={
                        "en": "Marine Engineer (Retired)",
                        "bn": "অবসরপ্রাপ্ত মেরিন ইঞ্জিনিয়ার",
                    },
                    mother_occupation={"en": "Homemaker", "bn": "গৃহিণী"},
                    siblings_summary={"en": "1 younger sister (MBA student)", "bn": "১ ছোট বোন (এমবিএ শিক্ষার্থী)"},
                    family_background={
                        "en": "Long-standing Chattogram family living in Panchlaish. Parents are open-minded, welcoming, and deeply supportive.",
                        "bn": "চট্টগ্রামের পাঁচলাইশে বসবাসরত সুপ্রতিষ্ঠিত পরিবার। বাবা-মা উদার, অতিথিপরায়ণ ও শিক্ষানুরাগী।",
                    },
                    guardian_name={
                        "en": "Engr. Kabir Uddin (Father)",
                        "bn": "প্রকৌশলী কবির উদ্দিন (বাবা)",
                    },
                    guardian_phone="+880 1715-001161",
                    religious_practice_level="moderate",
                    prayer_habit={
                        "en": "Prays regularly & observes Islamic ethics",
                        "bn": "নিয়মিত নামাজ ও ইসলামী মূল্যবোধ চর্চা",
                    },
                    religious_practices={
                        "en": "Tries to balance everyday spiritual mindfulness with warmth and humility.",
                        "bn": "দৈনন্দিন জীবনে ধর্মীয় সচেতনতা ও বিনয় বজায় রাখার চেষ্টা করেন।",
                    },
                    lifestyle={
                        "en": "Enjoys sketching, heritage Jamdani textiles, hosting family dinners, and quiet coastal mornings.",
                        "bn": "ছবি আঁকা, ঐতিহ্যবাহী জামদানি শিল্প, পরিবারের সাথে আড্ডা ও ভোরের স্নিগ্ধ পরিবেশ ভালোবাসেন।",
                    },
                    dietary_preference={"en": "Halal, balanced diet", "bn": "হালাল ও সুষম খাবার"},
                    smoking_habit={"en": "Non-smoker", "bn": "অধূমপায়ী"},
                    partner_age_min=28,
                    partner_age_max=35,
                    partner_height_range="5' 7\" – 6' 1\"",
                    partner_location_pref="Chattogram or Dhaka",
                    partner_expectations={
                        "en": "Looking for a sincere, mature partner who respects family ties, appreciates art or learning, and approaches life with calm optimism.",
                        "bn": "আন্তরিক, পরিণতমনস্ক ও পরিবারকে সম্মানকারী জীবনসঙ্গী খুঁজছি যিনি ইতিবাচক দৃষ্টিভঙ্গিতে জীবনকে দেখেন।",
                    },
                    match_category="recommended",
                    created_at=now - timedelta(days=9),
                ),
            ),
            (
                User(
                    id="usr-1158",
                    phone="+8801712001190",
                    onboarding_completed=True,
                    photo_privacy="everyone",
                    contact_privacy="accepted_only",
                    phone_verified_at=now - timedelta(days=6),
                    biodata_reviewed_at=now - timedelta(days=6),
                    identity_verified_at=now - timedelta(days=6),
                ),
                BiodataProfile(
                    id="bd-1158",
                    user_id="usr-1158",
                    code="NKH-1158",
                    managed_by="myself",
                    guardian_relation=None,
                    gender="groom",
                    name={"en": "Farhan Hossain", "bn": "ফারহান হোসেন"},
                    privacy_display_name={"en": "Farhan H.", "bn": "ফারহান হো."},
                    date_of_birth="1996-05-18",
                    age=30,
                    height_cm=178,
                    blood_group="O+",
                    marital_status="unmarried",
                    religion="islam",
                    division="dhaka",
                    district="dhaka",
                    upazila="Uttara",
                    hometown={"en": "Rajshahi", "bn": "রাজশাহী"},
                    current_location={"en": "Dhaka, Bangladesh", "bn": "ঢাকা, বাংলাদেশ"},
                    photos=[ASSETS["farhan"]],
                    about={
                        "en": "Principal structural engineer with a calm disposition and deep commitment to family wellbeing. Looking for a peaceful home rooted in faith, trust, and mutual kindness.",
                        "bn": "শান্ত স্বভাবের একজন স্ট্রাকচারাল ইঞ্জিনিয়ার, পরিবারের কল্যাণ ও মানসিক প্রশান্তিকে সর্বাধিক গুরুত্ব দিই। বিশ্বাস, ভালোবাসা ও দ্বীনের ভিত্তিতে একটি সুন্দর সংসার গড়তে চাই।",
                    },
                    education_level="masters",
                    education_degree={
                        "en": "M.Sc. in Civil Engineering",
                        "bn": "পুরকৌশলে এম.এসসি.",
                    },
                    institution={"en": "BUET, Dhaka", "bn": "বুয়েট, ঢাকা"},
                    education_details={
                        "en": "B.Sc. and M.Sc. in Civil & Structural Engineering from BUET. SSC & HSC from Rajshahi Collegiate School and Rajshahi College.",
                        "bn": "বুয়েট থেকে পুরকৌশলে বি.এসসি. ও এম.এসসি.। রাজশাহী কলেজিয়েট স্কুল ও রাজশাহী কলেজ থেকে এসএসসি ও এইচএসসি।",
                    },
                    profession_category="engineering",
                    profession_title={
                        "en": "Principal Structural Engineer",
                        "bn": "প্রধান স্ট্রাকচারাল ইঞ্জিনিয়ার",
                    },
                    organization={
                        "en": "Apex Infrastructure Consultants",
                        "bn": "অ্যাপেক্স ইনফ্রাস্ট্রাকচার কনসালট্যান্টস",
                    },
                    career_details={
                        "en": "7 years of experience in urban bridge and resilient building engineering across Dhaka.",
                        "bn": "ঢাকায় ৭ বছর ধরে অবকাঠামো ও নিরাপদ ভবন নকশায় কর্মরত।",
                    },
                    family_type={"en": "Close-knit academic family", "bn": "শিক্ষানুরাগী একক পরিবার"},
                    father_occupation={
                        "en": "Retired University Professor",
                        "bn": "অবসরপ্রাপ্ত বিশ্ববিদ্যালয় অধ্যাপক",
                    },
                    mother_occupation={"en": "Homemaker", "bn": "গৃহিণী"},
                    siblings_summary={
                        "en": "1 younger sister (Doctor, married)",
                        "bn": "১ ছোট বোন (চিকিৎসক, বিবাহিত)",
                    },
                    family_background={
                        "en": "Educated and humble family from Rajshahi, currently residing in Uttara Sector 7, Dhaka.",
                        "bn": "রাজশাহীর শিক্ষিত ও মার্জিত পরিবার, বর্তমানে ঢাকার উত্তরা ৭ নম্বর সেক্টরে বসবাসরত।",
                    },
                    guardian_name={
                        "en": "Prof. Mahmudul Hossain (Father)",
                        "bn": "অধ্যাপক মাহমুদুল হোসেন (বাবা)",
                    },
                    guardian_phone="+880 1712-001190",
                    religious_practice_level="practicing",
                    prayer_habit={
                        "en": "Regular five daily prayers & Jumuah",
                        "bn": "নিয়মিত পাঁচ ওয়াক্ত নামাজ ও জুমআ আদায়",
                    },
                    religious_practices={
                        "en": "Committed to halal livelihood, kindness to parents, and gentle prophetic character at home.",
                        "bn": "হালাল রিজিক, পিতা-মাতার খেদমত এবং সংসারে সুন্নাহসম্মত কোমল আচরণে অঙ্গীকারবদ্ধ।",
                    },
                    lifestyle={
                        "en": "Early riser, enjoys morning walks, history books, and traveling with family across Bangladesh.",
                        "bn": "ভোরে ওঠার অভ্যাস, প্রাতঃভ্রমণ, ইতিহাসগ্রন্থ পাঠ ও পরিবারের সাথে দেশভ্রমণ পছন্দ করেন।",
                    },
                    dietary_preference={"en": "Halal", "bn": "হালাল খাবার"},
                    smoking_habit={"en": "Non-smoker", "bn": "অধূমপায়ী"},
                    partner_age_min=22,
                    partner_age_max=28,
                    partner_height_range="5' 2\" – 5' 7\"",
                    partner_location_pref="Dhaka or Rajshahi",
                    partner_expectations={
                        "en": "Hoping to meet a gentle, educated, and practicing bride who values sincerity, family harmony, and shared growth.",
                        "bn": "শিক্ষিত, বিনয়ী ও দ্বীনদার জীবনসঙ্গী খুঁজছি যিনি আন্তরিকতা ও পারিবারিক সম্প্রীতিকে মূল্য দেন।",
                    },
                    match_category="recommended",
                    created_at=now - timedelta(days=6),
                ),
            ),
            (
                User(
                    id="usr-1193",
                    phone="+8801911001145",
                    onboarding_completed=True,
                    photo_privacy="everyone",
                    contact_privacy="accepted_only",
                    phone_verified_at=now - timedelta(days=3),
                    biodata_reviewed_at=now - timedelta(days=3),
                    identity_verified_at=None,
                ),
                BiodataProfile(
                    id="bd-1193",
                    user_id="usr-1193",
                    code="NKH-1193",
                    managed_by="someone_else",
                    guardian_relation="sister",
                    gender="groom",
                    name={"en": "Tariqul Islam", "bn": "তারিকুল ইসলাম"},
                    privacy_display_name={"en": "Tariqul I.", "bn": "তারিকুল ই."},
                    date_of_birth="1998-01-27",
                    age=28,
                    height_cm=175,
                    blood_group="AB+",
                    marital_status="unmarried",
                    religion="islam",
                    division="dhaka",
                    district="gazipur",
                    upazila="Gazipur Sadar",
                    hometown={"en": "Mymensingh", "bn": "ময়মনসিংহ"},
                    current_location={"en": "Dhaka (Banani)", "bn": "ঢাকা (বনানী)"},
                    photos=[ASSETS["tariq"]],
                    about={
                        "en": "Warm, dependable software engineering lead who loves problem solving and weekend tea with family. Profile created together with my elder sister.",
                        "bn": "আন্তরিক ও দায়িত্বশীল সফটওয়্যার ইঞ্জিনিয়ারিং লিড; সমস্যা সমাধান এবং ছুটির দিনে পরিবারের সাথে সময় কাটাতে ভালোবাসি। বড় বোনের সাথে যৌথভাবে প্রোফাইলটি তৈরি।",
                    },
                    education_level="honours",
                    education_degree={
                        "en": "B.Sc. in Computer Science & Engineering",
                        "bn": "সিএসই-তে বি.এসসি.",
                    },
                    institution={"en": "SUST, Sylhet", "bn": "শাবিপ্রবি, সিলেট"},
                    education_details={
                        "en": "Graduated from Shahjalal University of Science & Technology (SUST) in CSE.",
                        "bn": "শাহজালাল বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় থেকে কম্পিউটার সায়েন্সে স্নাতক।",
                    },
                    profession_category="software",
                    profession_title={"en": "Engineering Lead", "bn": "ইঞ্জিনিয়ারিং লিড"},
                    organization={"en": "Pathao / Fintech Platform", "bn": "দেশীয় ফিনটেক প্রতিষ্ঠান"},
                    career_details={
                        "en": "Leads a 9-member product engineering team in Dhaka with flexible hybrid schedule.",
                        "bn": "ঢাকায় ৯ সদস্যের প্রোডাক্ট ইঞ্জিনিয়ারিং দলের নেতৃত্ব দিচ্ছেন।",
                    },
                    family_type={"en": "Warm middle-class family", "bn": "আন্তরিক মধ্যবিত্ত পরিবার"},
                    father_occupation={
                        "en": "Retired Agriculture Officer",
                        "bn": "অবসরপ্রাপ্ত কৃষি কর্মকর্তা",
                    },
                    mother_occupation={"en": "Homemaker", "bn": "গৃহিণী"},
                    siblings_summary={
                        "en": "1 elder sister (Banker, married)",
                        "bn": "১ বড় বোন (ব্যাংকার, বিবাহিত)",
                    },
                    family_background={
                        "en": "Simple, principled family originally from Mymensingh, settled between Gazipur and Dhaka.",
                        "bn": "ময়মনসিংহের সৎ ও সাদাসিধে পরিবার, বর্তমানে গাজীপুর ও ঢাকায় বসবাসরত।",
                    },
                    guardian_name={
                        "en": "Samira Islam (Elder Sister)",
                        "bn": "সামিরা ইসলাম (বড় বোন)",
                    },
                    guardian_phone="+880 1911-001145",
                    religious_practice_level="moderate",
                    prayer_habit={
                        "en": "Regular daily prayers",
                        "bn": "নিয়মিত নামাজ আদায়ের চেষ্টা",
                    },
                    religious_practices={
                        "en": "Respects Islamic teachings deeply and strives to grow steadily in practice.",
                        "bn": "ইসলামী শিক্ষার প্রতি গভীর শ্রদ্ধাশীল এবং নিয়মিত চর্চায় সচেষ্ট।",
                    },
                    lifestyle={
                        "en": "Enjoys cricket, photography, mentoring young developers, and home-cooked khichuri on rainy evenings.",
                        "bn": "ক্রিকেট, ফটোগ্রাফি, নবীনদের শেখানো ও বৃষ্টির বিকেলে ঘরোয়া খিচুড়ি পছন্দ করেন।",
                    },
                    dietary_preference={"en": "Halal", "bn": "হালাল খাবার"},
                    smoking_habit={"en": "Non-smoker", "bn": "অধূমপায়ী"},
                    partner_age_min=22,
                    partner_age_max=27,
                    partner_height_range="5' 1\" – 5' 6\"",
                    partner_location_pref="Dhaka or Gazipur",
                    partner_expectations={
                        "en": "Looking for a kind, well-mannered partner with a supportive outlook—whether career-focused or homemaker.",
                        "bn": "আন্তরিক, সদালাপী ও ইতিবাচক মানসিকতার জীবনসঙ্গী খুঁজছি—কর্মজীবী বা গৃহিণী যেকোনো ক্ষেত্রেই শ্রদ্ধাশীল।",
                    },
                    match_category="recent",
                    created_at=now - timedelta(days=3),
                ),
            ),
            (
                User(
                    id="usr-1210",
                    phone="+8801716001219",
                    onboarding_completed=True,
                    photo_privacy="on_request",
                    contact_privacy="guardian_only",
                    phone_verified_at=now - timedelta(days=1),
                    biodata_reviewed_at=now - timedelta(days=1),
                    identity_verified_at=now - timedelta(days=1),
                ),
                BiodataProfile(
                    id="bd-1210",
                    user_id="usr-1210",
                    code="NKH-1210",
                    managed_by="someone_else",
                    guardian_relation="brother",
                    gender="bride",
                    name={"en": "Sadia Afrin", "bn": "সাদিয়া আফরিন"},
                    privacy_display_name={"en": "Sadia A.", "bn": "সাদিয়া আ."},
                    date_of_birth="2001-06-04",
                    age=25,
                    height_cm=158,
                    blood_group="B+",
                    marital_status="unmarried",
                    religion="islam",
                    division="rajshahi",
                    district="rajshahi",
                    upazila="Boalia",
                    hometown={"en": "Rajshahi", "bn": "রাজশাহী"},
                    current_location={"en": "Rajshahi, Bangladesh", "bn": "রাজশাহী, বাংলাদেশ"},
                    photos=[ASSETS["tasnim"]],
                    about={
                        "en": "Soft-spoken, creative economics graduate from Rajshahi University. Deeply attached to family warmth, hospitality, and Islamic simplicity.",
                        "bn": "মৃদুভাষী ও সৃজনশীল, রাজশাহী বিশ্ববিদ্যালয় থেকে অর্থনীতিতে স্নাতক। পারিবারিক আন্তরিকতা ও ইসলামী সরলতায় বিশ্বাসী।",
                    },
                    education_level="masters",
                    education_degree={"en": "MSS in Economics", "bn": "অর্থনীতিতে এমএসএস"},
                    institution={"en": "University of Rajshahi", "bn": "রাজশাহী বিশ্ববিদ্যালয়"},
                    education_details={
                        "en": "Completed BSS Honours and MSS in Economics with first class.",
                        "bn": "অর্থনীতিতে প্রথম শ্রেণিতে অনার্স ও মাস্টার্স সম্পন্ন করেছেন।",
                    },
                    profession_category="banking",
                    profession_title={
                        "en": "Management Trainee Officer",
                        "bn": "ম্যানেজমেন্ট ট্রেইনি অফিসার",
                    },
                    organization={
                        "en": "Islami Bank Bangladesh",
                        "bn": "ইসলামী ব্যাংক বাংলাদেশ",
                    },
                    career_details={
                        "en": "Recently joined Islamic banking sector; open to relocating after marriage based on family consultation.",
                        "bn": "সম্প্রতি ইসলামী ব্যাংকিং খাতে যোগ দিয়েছেন; বিবাহপরবর্তী পারিবারিক পরামর্শ অনুযায়ী অবস্থান পরিবর্তনে আগ্রহী।",
                    },
                    family_type={"en": "Traditional educated family", "bn": "শিক্ষিত ও ঐতিহ্যবাহী পরিবার"},
                    father_occupation={
                        "en": "Government College Principal (Retired)",
                        "bn": "অবসরপ্রাপ্ত সরকারি কলেজ অধ্যক্ষ",
                    },
                    mother_occupation={"en": "Homemaker", "bn": "গৃহিণী"},
                    siblings_summary={
                        "en": "1 elder brother (BCS Cadre, married)",
                        "bn": "১ বড় ভাই (বিসিএস ক্যাডার, বিবাহিত)",
                    },
                    family_background={
                        "en": "Well-known academic family in Boalia, Rajshahi with strong roots in modesty and hospitality.",
                        "bn": "রাজশাহীর বোয়ালিয়ায় সুপরিচিত শিক্ষানুরাগী পরিবার।",
                    },
                    guardian_name={
                        "en": "Tanvir Rahman (Elder Brother)",
                        "bn": "তানভীর রহমান (বড় ভাই)",
                    },
                    guardian_phone="+880 1716-001219",
                    religious_practice_level="practicing",
                    prayer_habit={
                        "en": "Regular five daily prayers & hijab",
                        "bn": "নিয়মিত পাঁচ ওয়াক্ত নামাজ ও পর্দা পালন",
                    },
                    religious_practices={
                        "en": "Prefers privacy for personal photographs until families connect respectfully.",
                        "bn": "পারিবারিক সম্মতির আগে ব্যক্তিগত ছবির গোপনীয়তা বজায় রাখতে পছন্দ করেন।",
                    },
                    lifestyle={
                        "en": "Loves calligraphy, cooking traditional pithas, and spending time with nieces and nephews.",
                        "bn": "ক্যালিগ্রাফি, ঐতিহ্যবাহী পিঠা তৈরি এবং পরিবারের ছোটদের সাথে সময় কাটাতে ভালোবাসেন।",
                    },
                    dietary_preference={"en": "Strictly halal", "bn": "সম্পূর্ণ হালাল"},
                    smoking_habit={"en": "Non-smoker", "bn": "অধূমপায়ী"},
                    partner_age_min=27,
                    partner_age_max=33,
                    partner_height_range="5' 6\" – 6' 0\"",
                    partner_location_pref="Rajshahi or Dhaka",
                    partner_expectations={
                        "en": "Looking for an honest, practicing, well-settled groom from a caring and respectful Bangladeshi family.",
                        "bn": "সৎ, দ্বীনদার ও প্রতিষ্ঠিত পাত্র খুঁজছি যিনি যত্নশীল ও সম্ভ্রান্ত পরিবারের সন্তান।",
                    },
                    match_category="recent",
                    created_at=now - timedelta(days=1),
                ),
            ),
        ]

        db.add(rafiqur_user)
        db.add(rafiqur_bio)
        for user_obj, bio_obj in seeded_members:
            db.add(user_obj)
            db.add(bio_obj)
        await db.flush()

        # 3. Initial Shortlist (Rafiqur shortlisted Nusrat bd-1042)
        db.add(Shortlist(user_id=rafiqur_user.id, target_biodata_id="bd-1042"))

        # 4. Initial Interests
        db.add_all(
            [
                Interest(
                    id="int-1",
                    sender_user_id="usr-1089",
                    receiver_user_id=rafiqur_user.id,
                    status="pending",
                    note={
                        "en": "Assalamu Alaikum. We viewed your biodata with our daughter and felt our families share similar values. Would love to connect.",
                        "bn": "আসসালামু আলাইকুম। আমাদের মেয়ের জন্য আপনার বায়োডাটাটি দেখে খুব ভালো লেগেছে। দুই পরিবারের কথা বলার আগ্রহ রইল।",
                    },
                    created_at=now - timedelta(hours=2),
                    updated_at=now - timedelta(hours=2),
                ),
                Interest(
                    id="int-2",
                    sender_user_id=rafiqur_user.id,
                    receiver_user_id="usr-1124",
                    status="accepted",
                    note={
                        "en": "Wa Alaikum Assalam. Thank you for reaching out — my parents would be glad to speak further.",
                        "bn": "ওয়ালাইকুম আসসালাম। যোগাযোগের জন্য ধন্যবাদ — আমার বাবা-মা কথা বলতে আগ্রহী।",
                    },
                    created_at=now - timedelta(days=1, hours=4),
                    updated_at=now - timedelta(days=1),
                ),
                Interest(
                    id="int-3",
                    sender_user_id=rafiqur_user.id,
                    receiver_user_id="usr-1210",
                    status="pending",
                    note={
                        "en": "Assalamu Alaikum. My family appreciated your biodata and would be honoured to introduce ourselves.",
                        "bn": "আসসালামু আলাইকুম। আপনার বায়োডাটা আমাদের পরিবারের খুব পছন্দ হয়েছে। পরিচিত হওয়ার সুযোগ পেলে খুশি হব।",
                    },
                    created_at=now - timedelta(days=2),
                    updated_at=now - timedelta(days=2),
                ),
            ]
        )

        # 5. Initial Accepted Conversation (Rafiqur <-> Tahmina)
        user_a, user_b = sorted([rafiqur_user.id, "usr-1124"])
        conv = Conversation(
            id="conv-1",
            user_a_id=user_a,
            user_b_id=user_b,
            guardian_included=True,
            created_at=now - timedelta(days=1),
            updated_at=now - timedelta(hours=1),
        )
        db.add(conv)
        await db.flush()

        db.add_all(
            [
                Message(
                    id="m-1",
                    conversation_id=conv.id,
                    sender_user_id=rafiqur_user.id,
                    body="Assalamu Alaikum. Thank you for accepting our interest. My father and I appreciated your family background very much.",
                    is_read=True,
                    created_at=now - timedelta(days=1),
                ),
                Message(
                    id="m-2",
                    conversation_id=conv.id,
                    sender_user_id="usr-1124",
                    body="Wa Alaikum Assalam, Rafiqur bhai. Thank you for the kind message. My parents also reviewed your biodata.",
                    is_read=False,
                    created_at=now - timedelta(hours=1, minutes=10),
                ),
                Message(
                    id="m-3",
                    conversation_id=conv.id,
                    sender_user_id="usr-1124",
                    body="Would Friday afternoon after Asr be a convenient time for our fathers to speak briefly over the phone?",
                    is_read=False,
                    created_at=now - timedelta(hours=1),
                ),
            ]
        )

        # 6. Initial Notifications for Rafiqur
        db.add_all(
            [
                Notification(
                    id="n-1",
                    user_id=rafiqur_user.id,
                    type="interest_received",
                    title={"en": "New family interest received", "bn": "নতুন পারিবারিক প্রস্তাব এসেছে"},
                    body={
                        "en": "Dr. Tasnim Chowdhury’s family sent an interest in your biodata.",
                        "bn": "ডা. তাসনিম চৌধুরীর পরিবার আপনার বায়োডাটায় আগ্রহ প্রকাশ করেছেন।",
                    },
                    target_path="/interests",
                    is_read=False,
                    created_at=now - timedelta(hours=2),
                ),
                Notification(
                    id="n-2",
                    user_id=rafiqur_user.id,
                    type="message",
                    title={"en": "New message from Tahmina Sultana", "bn": "তাহমিনা সুলতানার নতুন বার্তা"},
                    body={
                        "en": "Suggested a Friday afternoon family phone call.",
                        "bn": "শুক্রবার আসরের পর পারিবারিক ফোনালাপের প্রস্তাব দিয়েছেন।",
                    },
                    target_path="/messages",
                    is_read=False,
                    created_at=now - timedelta(hours=1),
                ),
                Notification(
                    id="n-3",
                    user_id=rafiqur_user.id,
                    type="biodata_review",
                    title={"en": "Biodata review complete", "bn": "বায়োডাটা পর্যালোচনা সম্পন্ন"},
                    body={
                        "en": "Your biodata passed editorial clarity review for family trust.",
                        "bn": "আপনার বায়োডাটা পারিবারিক আস্থার জন্য পর্যালোচনা সম্পন্ন হয়েছে।",
                    },
                    target_path="/profile",
                    is_read=True,
                    created_at=now - timedelta(days=3),
                ),
            ]
        )

        await db.commit()
        print("NIKAH PostgreSQL database seeded successfully.")


if __name__ == "__main__":
    asyncio.run(seed_database())
