import React, { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { RadioCard } from '../ui/RadioCard';

export interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export const ReportProfileModal: React.FC<ReportModalProps> = ({
  open,
  onClose,
  onSubmit,
}) => {
  const { t } = useLanguage();
  const [reason, setReason] = useState<string>('inaccurate');

  const reasons = [
    { id: 'inaccurate', label: t.biodata.reportReasons.inaccurate },
    { id: 'impersonation', label: t.biodata.reportReasons.impersonation },
    { id: 'inappropriate', label: t.biodata.reportReasons.inappropriate },
    { id: 'scam', label: t.biodata.reportReasons.scam },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.biodata.reportTitle}
      subtitle={t.biodata.reportSubtitle}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              onSubmit(reason);
              onClose();
            }}
          >
            {t.biodata.submitReport}
          </Button>
        </>
      }
    >
      <div className="space-y-2.5" role="radiogroup">
        {reasons.map((item) => (
          <RadioCard
            key={item.id}
            compact
            selected={reason === item.id}
            onSelect={() => setReason(item.id)}
            title={item.label}
          />
        ))}
      </div>
    </Modal>
  );
};
