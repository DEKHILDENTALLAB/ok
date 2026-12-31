import { type FormEvent, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Paperclip,
  Phone,
  Printer,
  Send,
  Share2,
} from 'lucide-react';
import {
  LAB_INFO,
  type EstimateEntry,
  formatMillimes,
} from '../data/catalog';
import { DentalChart, getWorkById, sortTeeth } from './DentalChart';
import {
  type AttachedStlFile,
  StlDropzone,
  formatFileSize,
} from './StlDropzone';
import {
  type AttachedShadePhoto,
  ShadePhotosDropzone,
} from './ShadePhotosDropzone';
import { DoctorAccountCard } from './DoctorAccountCard';
import { OrderSlipCard } from './OrderSlipCard';
import { useAuth } from '../context/AuthContext';
import { PRECISION_EASE, Reveal } from './MotionPrimitives';
import { SectionBackdrop } from './SectionBackdrop';
import {
  formatFrenchDate,
  formatIsoDate,
  formatIsoDateToFrench,
  generateOrderNumber,
  isDeliveryDateBeforeOrderDate,
  type OrderSlipData,
} from '../utils/orderSlip';
import {
  computeBridgeGroups,
  formatBridgeSpan,
  pruneBridgeLinks,
} from '../utils/dentalSelection';

interface ContactSectionProps {
  estimate: EstimateEntry[];
  transferSignal: number;
  discoverySignal: number;
}

type RequestType = 'decouverte' | 'devis' | 'empreinte' | 'renseignement' | 'reparation';

const REQUEST_TYPE_LABELS: Record<RequestType, string> = {
  decouverte: 'Offre de découverte (−50 % sur 1ère commande)',
  devis: 'Demande de devis',
  empreinte: 'Envoi / collecte d’empreinte',
  reparation: 'Réparation / urgence',
  renseignement: 'Renseignement technique',
};

interface FormErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  deliveryDate?: string;
  message?: string;
}

const SAVED_PHONE_STORAGE_KEY = 'dekhil-dental-lab-phone-v1';

function loadSavedPhone(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(SAVED_PHONE_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function ContactSection({
  estimate,
  transferSignal,
  discoverySignal,
}: ContactSectionProps) {
  const { authReady, profile, user, recordOrder, saveProfileDetails } = useAuth();
  const [fullName, setFullName] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [patientName, setPatientName] = useState('');
  const [selectedTeeth, setSelectedTeeth] = useState<string[]>([]);
  const [toothRestorations, setToothRestorations] = useState<Record<string, string>>({});
  const [bridgeLinks, setBridgeLinks] = useState<string[]>([]);
  const [stlFiles, setStlFiles] = useState<AttachedStlFile[]>([]);
  const [shadeCode, setShadeCode] = useState('');
  const [shadePhotos, setShadePhotos] = useState<AttachedShadePhoto[]>([]);
  const [phone, setPhone] = useState<string>(() => loadSavedPhone());
  const [email, setEmail] = useState('');
  const [requestType, setRequestType] = useState<RequestType>('devis');
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState('');
  const [message, setMessage] = useState('');
  const [includeEstimate, setIncludeEstimate] = useState(true);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'sent' | 'fallback'>('idle');
  const [submitNotice, setSubmitNotice] = useState<string | null>(null);
  const [sentAttachments, setSentAttachments] = useState<
    Array<{ filename: string; size: number; kind?: 'stl' | 'photo' }>
  >([]);
  const [shareError, setShareError] = useState<string | null>(null);
  const [gmailOpenedNotice, setGmailOpenedNotice] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [orderMeta, setOrderMeta] = useState<{ orderNumber: string; orderDate: string }>(() => {
    const now = new Date();
    return {
      orderNumber: generateOrderNumber(now),
      orderDate: formatFrenchDate(now),
    };
  });
  const [printPortalTarget, setPrintPortalTarget] = useState<HTMLElement | null>(null);

  const attachedEntries = [...stlFiles, ...shadePhotos];
  const attachedFiles = attachedEntries.map((entry) => entry.file);

  const supportsWebShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function';

  const sanitizeFileSlug = (raw: string) =>
    raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 36)
      .toLowerCase();

  const getOrderSummaryFilename = () => {
    const label = sanitizeFileSlug(patientName.trim() || fullName.trim() || 'cabinet');
    const datePart = new Date().toISOString().slice(0, 10);
    return `commande_dekhil_${label}_${datePart}.txt`;
  };

  const buildOrderSummaryFile = () => {
    const content = `\uFEFF${formatRequestBody()}\n`;
    return new File([content], getOrderSummaryFilename(), {
      type: 'text/plain;charset=utf-8',
    });
  };

  const canShareFiles = (() => {
    if (!supportsWebShare) return false;
    try {
      const probeSummary = buildOrderSummaryFile();
      if (navigator.canShare({ files: [probeSummary, ...attachedFiles] })) {
        return true;
      }
      return navigator.canShare({ files: [probeSummary] });
    } catch {
      return false;
    }
  })();

  const estimateTotal = estimate.reduce(
    (sum, entry) => sum + entry.item.priceMillimes * entry.quantity,
    0
  );

  // Manage dedicated body portal node for clean 11cm × 15cm printing
  useEffect(() => {
    if (typeof document === 'undefined') return;
    let node = document.getElementById('ddl-print-portal');
    if (!node) {
      node = document.createElement('div');
      node.id = 'ddl-print-portal';
      document.body.appendChild(node);
    } else {
      node.style.removeProperty('display');
    }
    setPrintPortalTarget(node);

    const handleBeforePrint = () => {
      if (node && node.querySelector('[data-testid="order-slip-print"]')) {
        document.body.classList.add('printing-order-slip');
      }
    };
    const handleAfterPrint = () => {
      document.body.classList.remove('printing-order-slip');
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
      document.body.classList.remove('printing-order-slip');
    };
  }, []);

  // Auto-fill doctor fields from signed-in profile when still empty
  useEffect(() => {
    if (!profile) return;
    if (profile.fullName) setFullName((prev) => prev || profile.fullName);
    if (profile.clinicName) setClinicName((prev) => prev || profile.clinicName);
    if (profile.phone) {
      setPhone((prev) => prev || profile.phone);
      try {
        window.localStorage.setItem(SAVED_PHONE_STORAGE_KEY, profile.phone);
      } catch {
        // Ignore storage errors
      }
    }
    if (profile.email) setEmail((prev) => prev || profile.email);
  }, [profile]);

  const persistDoctorPhone = (rawPhone: string) => {
    const trimmed = rawPhone.trim().slice(0, 40);
    const digitsOnly = trimmed.replace(/\D/g, '');
    if (digitsOnly.length < 8) return;

    try {
      window.localStorage.setItem(SAVED_PHONE_STORAGE_KEY, trimmed);
    } catch {
      // Ignore storage errors
    }

    if (user && profile) {
      const currentProfilePhone = (profile.phone || '').trim();
      if (trimmed !== currentProfilePhone) {
        const safeName = (profile.fullName || fullName).trim().slice(0, 120);
        if (safeName.length >= 2) {
          void saveProfileDetails({
            fullName: safeName,
            clinicName: (profile.clinicName || clinicName).trim().slice(0, 140),
            phone: trimmed,
          }).catch(() => {
            // Non-blocking: localStorage fallback still retains the phone number
          });
        }
      }
    }
  };

  useEffect(() => {
    if (transferSignal > 0 && estimate.length > 0) {
      setRequestType('devis');
      setIncludeEstimate(true);
      setSubmitStatus('idle');
      setSubmitNotice(null);
    }
  }, [transferSignal, estimate.length]);

  useEffect(() => {
    if (discoverySignal > 0) {
      setRequestType('decouverte');
      setSubmitStatus('idle');
      setSubmitNotice(null);
      setMessage((prev) =>
        prev.trim()
          ? prev
          : 'Bonjour Dekhil Hamadi, je souhaite bénéficier de l’offre de découverte (−50 % sur ma première commande) ou planifier une courte rencontre au cabinet.'
      );
      setErrors((prev) => ({ ...prev, message: undefined }));
    }
  }, [discoverySignal]);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (fullName.trim().length < 2) {
      next.fullName = 'Veuillez indiquer votre nom ou celui du praticien.';
    }
    const cleanPhone = phone.replace(/\s+/g, '');
    if (cleanPhone.length < 8) {
      next.phone = 'Veuillez saisir un numéro de téléphone valide (au moins 8 chiffres).';
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Adresse e-mail invalide.';
    }
    if (isDeliveryDateBeforeOrderDate(estimatedDeliveryDate, new Date())) {
      next.deliveryDate =
        'La date de livraison ne peut pas être antérieure à la date du jour.';
    }
    if (
      message.trim().length < 8 &&
      !(includeEstimate && estimate.length > 0) &&
      selectedTeeth.length === 0 &&
      stlFiles.length === 0 &&
      shadePhotos.length === 0 &&
      !shadeCode.trim()
    ) {
      next.message =
        'Veuillez préciser votre besoin, sélectionner des dents ou déposer un fichier/photo.';
    }
    return next;
  };

  const formatRequestBody = () => {
    const typeLabels: Record<RequestType, string> = {
      decouverte: 'Offre de découverte (−50 % sur 1ère commande)',
      devis: 'Demande de devis',
      empreinte: 'Envoi / collecte d’empreinte',
      reparation: 'Réparation / urgence',
      renseignement: 'Renseignement technique',
    };

    const sortedTeeth = sortTeeth(selectedTeeth);
    const toothRestorationEntries = sortedTeeth
      .map((num) => ({ num, item: getWorkById(toothRestorations[num]) }))
      .filter((entry): entry is { num: string; item: NonNullable<typeof entry.item> } =>
        Boolean(entry.item)
      );

    const lines = [
      `Objet : ${typeLabels[requestType]} — Dekhil Dental Lab`,
      `Numéro de la commande : ${orderMeta.orderNumber}`,
      `Date : ${orderMeta.orderDate}`,
      estimatedDeliveryDate
        ? `Date de livraison estimée : ${formatIsoDateToFrench(estimatedDeliveryDate)}`
        : '',
      `Praticien : ${fullName.trim()}`,
      clinicName.trim() ? `Cabinet : ${clinicName.trim()}` : '',
      patientName.trim() ? `Patient : ${patientName.trim()}` : '',
      sortedTeeth.length > 0
        ? `Dents concernées (FDI) : ${sortedTeeth.join(', ')} (${sortedTeeth.length})`
        : '',
      shadeCode.trim() ? `Teinte : ${shadeCode.trim()}` : '',
      `Téléphone : ${phone.trim()}`,
      email.trim() ? `E-mail : ${email.trim()}` : '',
      '',
    ];

    if (toothRestorationEntries.length > 0) {
      lines.push('Restaurations par dent :');
      for (const entry of toothRestorationEntries) {
        lines.push(`- Dent ${entry.num} : ${entry.item.name}`);
      }
      lines.push('');
    }

    const activeBridges = computeBridgeGroups(sortedTeeth, bridgeLinks);
    if (activeBridges.length > 0) {
      lines.push(
        `Bridges : ${activeBridges
          .map((group) => `${formatBridgeSpan(group)} (${group.length} éléments)`)
          .join(' · ')}`
      );
      lines.push('');
    }

    if (stlFiles.length > 0) {
      lines.push(
        submitStatus === 'sent'
          ? 'Fichiers STL / empreintes numériques joints :'
          : 'Fichiers STL / empreintes numériques à joindre :'
      );
      for (const f of stlFiles) {
        lines.push(`- ${f.name} (${formatFileSize(f.sizeBytes)})`);
      }
      lines.push('');
    }

    if (shadePhotos.length > 0) {
      lines.push(
        submitStatus === 'sent'
          ? 'Photos de teinte jointes :'
          : 'Photos de teinte à joindre :'
      );
      for (const p of shadePhotos) {
        lines.push(`- ${p.name} (${formatFileSize(p.sizeBytes)})`);
      }
      lines.push('');
    }

    if (includeEstimate && estimate.length > 0) {
      lines.push('Prestations sélectionnées (estimation) :');
      for (const e of estimate) {
        lines.push(
          `- ${e.quantity}x ${e.item.name} : ${formatMillimes(e.item.priceMillimes * e.quantity)} DT`
        );
      }
      lines.push(`Total indicatif : ${formatMillimes(estimateTotal)} DT`);
      lines.push('');
    }

    if (message.trim()) {
      lines.push('Observations / Détails du cas :');
      lines.push(message.trim());
    }

    return lines.filter((line, i, arr) => !(line === '' && arr[i - 1] === '')).join('\n');
  };

  const getSubjectText = () =>
    `[Dekhil Dental Lab] Demande de ${fullName.trim() || 'cabinet dentaire'}${
      patientName.trim() ? ` — ${patientName.trim()}` : ''
    }`;

  const buildGmailHref = () => {
    const su = encodeURIComponent(getSubjectText());
    const body = encodeURIComponent(formatRequestBody());
    return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(LAB_INFO.email)}&su=${su}&body=${body}`;
  };

  const buildWhatsappHref = () => {
    const text = encodeURIComponent(formatRequestBody());
    return `https://wa.me/21652045055?text=${text}`;
  };

  const submitOrder = async () => {
    if (!user) return;
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    persistDoctorPhone(phone);

    const now = new Date();
    const currentOrderMeta = {
      orderNumber: generateOrderNumber(now),
      orderDate: formatFrenchDate(now),
    };
    setOrderMeta(currentOrderMeta);

    setIsSubmitting(true);
    setSubmitNotice(null);

    try {
      const formData = new FormData();
      formData.append('orderNumber', currentOrderMeta.orderNumber);
      formData.append('orderDate', currentOrderMeta.orderDate);
      formData.append('fullName', fullName.trim());
      formData.append('clinicName', clinicName.trim());
      formData.append('patientName', patientName.trim());
      formData.append('phone', phone.trim());
      formData.append('email', email.trim());
      formData.append('requestType', requestType);
      const formattedDeliveryDate = formatIsoDateToFrench(estimatedDeliveryDate);
      if (formattedDeliveryDate) {
        formData.append('deliveryDate', formattedDeliveryDate);
      }
      formData.append('shadeCode', shadeCode.trim());
      const sortedTeethForSubmit = sortTeeth(selectedTeeth);
      const restorationsPayload = sortedTeethForSubmit
        .map((num) => {
          const item = getWorkById(toothRestorations[num]);
          return item ? { tooth: num, name: item.name } : null;
        })
        .filter((entry): entry is { tooth: string; name: string } => Boolean(entry));
      const restorationSummaryLines = restorationsPayload.map(
        (entry) => `- Dent ${entry.tooth} : ${entry.name}`
      );
      const prunedBridges = pruneBridgeLinks(bridgeLinks, sortedTeethForSubmit);
      const bridgeGroupsPayload = computeBridgeGroups(sortedTeethForSubmit, prunedBridges);
      const bridgeSummaryLine =
        bridgeGroupsPayload.length > 0
          ? `Bridges : ${bridgeGroupsPayload
              .map((group) => `${formatBridgeSpan(group)} (${group.length} éléments)`)
              .join(' · ')}`
          : '';
      const combinedMessage = [
        restorationSummaryLines.length > 0
          ? `Restaurations par dent :\n${restorationSummaryLines.join('\n')}`
          : '',
        bridgeSummaryLine,
        message.trim(),
      ]
        .filter(Boolean)
        .join('\n\n');

      formData.append('message', combinedMessage);
      formData.append('rawNotes', message.trim());
      formData.append('selectedTeeth', JSON.stringify(sortedTeethForSubmit));
      formData.append('bridgeLinks', JSON.stringify(prunedBridges));
      formData.append('restorations', JSON.stringify(restorationsPayload));

      if (includeEstimate && estimate.length > 0) {
        const itemsPayload = estimate.map((entry) => ({
          name: entry.item.name,
          quantity: entry.quantity,
          unitFormatted: formatMillimes(entry.item.priceMillimes),
          subtotalFormatted: formatMillimes(entry.item.priceMillimes * entry.quantity),
        }));
        formData.append('estimateItems', JSON.stringify(itemsPayload));
        formData.append('estimateTotalFormatted', formatMillimes(estimateTotal));
      }

      for (const stl of stlFiles) {
        formData.append('stlFiles', stl.file, stl.name);
      }
      for (const photo of shadePhotos) {
        formData.append('shadePhotos', photo.file, photo.name);
      }

      const response = await fetch('/api/orders', {
        method: 'POST',
        body: formData,
      });

      const data = (await response.json().catch(() => ({}))) as {
        sent?: boolean;
        error?: string;
        configured?: boolean;
        attachments?: Array<{ filename: string; size: number; kind?: 'stl' | 'photo' }>;
      };

      const deliveryOk = Boolean(response.ok && data.sent);

      if (deliveryOk) {
        setSentAttachments(
          Array.isArray(data.attachments)
            ? data.attachments
            : attachedEntries.map((entry) => ({ filename: entry.name, size: entry.sizeBytes }))
        );
        setSubmitStatus('sent');
      } else {
        setSentAttachments([]);
        setSubmitStatus('fallback');
        setSubmitNotice(
          data.error ||
            'L’envoi automatique n’est pas disponible pour le moment. Utilisez l’envoi direct ci-dessous.'
        );
      }

      if (user) {
        const estimateSummaryText =
          includeEstimate && estimate.length > 0
            ? estimate.map((entry) => `${entry.quantity}x ${entry.item.name}`).join(', ')
            : '';
        const submittedAt = new Date();
        const requestLabel = REQUEST_TYPE_LABELS[requestType] || 'Demande laboratoire';
        const slipSnapshot: OrderSlipData = {
          orderNumber: generateOrderNumber(submittedAt),
          orderDate: formatFrenchDate(submittedAt),
          deliveryDate: formattedDeliveryDate || undefined,
          requestTypeLabel: requestLabel,
          doctorName: fullName.trim() || 'Praticien',
          clinicName: clinicName.trim() || undefined,
          phone: phone.trim() || '—',
          email: email.trim() || undefined,
          patientName: patientName.trim() || undefined,
          shadeCode: shadeCode.trim() || undefined,
          selectedTeeth: sortedTeethForSubmit,
          bridgeLinks: prunedBridges.length > 0 ? prunedBridges : undefined,
          restorations: restorationsPayload.length > 0 ? restorationsPayload : undefined,
          estimateItems:
            includeEstimate && estimate.length > 0
              ? estimate.map((entry) => ({
                  name: entry.item.name,
                  quantity: entry.quantity,
                  unitFormatted: formatMillimes(entry.item.priceMillimes),
                  subtotalFormatted: formatMillimes(entry.item.priceMillimes * entry.quantity),
                }))
              : undefined,
          estimateTotalFormatted:
            includeEstimate && estimate.length > 0 ? formatMillimes(estimateTotal) : undefined,
          attachments: [
            ...stlFiles.map((f) => ({
              filename: f.name,
              sizeLabel: formatFileSize(f.sizeBytes),
              kind: 'stl' as const,
            })),
            ...shadePhotos.map((f) => ({
              filename: f.name,
              sizeLabel: formatFileSize(f.sizeBytes),
              kind: 'photo' as const,
            })),
          ],
          notes: message.trim() || undefined,
        };
        void recordOrder(
          {
            doctorName: fullName.trim(),
            clinicName: clinicName.trim(),
            patientName: patientName.trim(),
            requestType,
            selectedTeeth: sortedTeethForSubmit,
            shadeCode: shadeCode.trim(),
            estimateSummary: estimateSummaryText,
            estimateTotalDisplay:
              includeEstimate && estimate.length > 0 ? formatMillimes(estimateTotal) : '',
            attachmentNames: [...stlFiles, ...shadePhotos].map((f) => f.name),
            deliveryStatus: deliveryOk ? 'envoye' : 'manuel',
          },
          slipSnapshot
        ).catch(() => {
          // Order history save failure must not block email submission confirmation
        });
      }
    } catch {
      setSubmitStatus('fallback');
      setSubmitNotice(
        'Connexion impossible au serveur d’envoi. Vous pouvez transmettre la fiche directement par Gmail, WhatsApp ou messagerie.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitOrder();
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(formatRequestBody());
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
  };

  const handleDownloadFile = (file: File, filename: string) => {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadAllFiles = () => {
    const summaryFile = buildOrderSummaryFile();
    const allDownloads: Array<{ file: File; name: string }> = [
      { file: summaryFile, name: summaryFile.name },
      ...attachedEntries.map((entry) => ({ file: entry.file, name: entry.name })),
    ];
    allDownloads.forEach((entry, index) => {
      window.setTimeout(() => {
        handleDownloadFile(entry.file, entry.name);
      }, index * 220);
    });
  };

  const handleShareWithFiles = async () => {
    setShareError(null);
    const summaryFile = buildOrderSummaryFile();
    const fullBundle = [summaryFile, ...attachedFiles];

    try {
      if (supportsWebShare && navigator.canShare({ files: fullBundle })) {
        await navigator.share({
          title: getSubjectText(),
          text: formatRequestBody(),
          files: fullBundle,
        });
        return;
      }

      // Some browsers reject unknown MIME types like .stl; share the summary file + accepted files
      const acceptedFiles: File[] = [summaryFile];
      const rejectedNames: string[] = [];
      for (const entry of attachedEntries) {
        if (supportsWebShare && navigator.canShare({ files: [...acceptedFiles, entry.file] })) {
          acceptedFiles.push(entry.file);
        } else {
          rejectedNames.push(entry.name);
        }
      }

      await navigator.share({
        title: getSubjectText(),
        text: formatRequestBody(),
        files: acceptedFiles,
      });

      if (rejectedNames.length > 0) {
        setShareError(
          `Ce navigateur ne permet pas le partage direct de : ${rejectedNames.join(', ')}. Téléchargez ces fichiers ci-dessous pour les joindre à Gmail ou WhatsApp.`
        );
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setShareError(
        'Le partage direct des fichiers n’a pas abouti sur ce navigateur. Téléchargez les fichiers ci-dessous pour les joindre à Gmail ou WhatsApp.'
      );
    }
  };

  const handleOpenGmailWithAttachments = () => {
    const summaryFilename = getOrderSummaryFilename();
    const fileNames = [summaryFilename, ...attachedEntries.map((entry) => entry.name)];
    handleDownloadAllFiles();
    try {
      void navigator.clipboard.writeText(formatRequestBody());
    } catch {
      // Ignore clipboard failures
    }
    setGmailOpenedNotice(
      attachedEntries.length > 0
        ? `Gmail est ouvert avec la commande pré-remplie. La fiche et vos ${attachedEntries.length} pièce(s) jointe(s) (${fileNames.join(', ')}) ont été téléchargées : glissez-les dans le message Gmail pour les joindre.`
        : `Gmail est ouvert avec la commande pré-remplie. La fiche (${summaryFilename}) a été téléchargée si vous souhaitez la joindre au message.`
    );
  };

  const handleNewRequest = () => {
    const isNewOrder = submitStatus === 'sent';
    setSubmitStatus('idle');
    setSubmitNotice(null);
    setSentAttachments([]);
    setShareError(null);
    setGmailOpenedNotice(null);
    setErrors({});

    if (isNewOrder) {
      for (const photo of shadePhotos) {
        if (photo.previewUrl) {
          URL.revokeObjectURL(photo.previewUrl);
        }
      }
      setPatientName('');
      setRequestType('devis');
      setEstimatedDeliveryDate('');
      setSelectedTeeth([]);
      setToothRestorations({});
      setBridgeLinks([]);
      setStlFiles([]);
      setShadeCode('');
      setShadePhotos([]);
      setMessage('');
      setIncludeEstimate(false);
      setCopiedSummary(false);

      const now = new Date();
      setOrderMeta({
        orderNumber: generateOrderNumber(now),
        orderDate: formatFrenchDate(now),
      });
    }
  };

  const requestTypeLabels = REQUEST_TYPE_LABELS;

  const buildOrderSlipData = (): OrderSlipData => {
    const sortedTeeth = sortTeeth(selectedTeeth);
    const restorations = sortedTeeth
      .map((num) => {
        const item = getWorkById(toothRestorations[num]);
        return item ? { tooth: num, name: item.name } : null;
      })
      .filter((entry): entry is { tooth: string; name: string } => Boolean(entry));

    const attachmentList =
      submitStatus === 'sent' && sentAttachments.length > 0
        ? sentAttachments.map((f) => ({
            filename: f.filename,
            sizeLabel: formatFileSize(f.size),
            kind: f.kind,
          }))
        : [
            ...stlFiles.map((f) => ({
              filename: f.name,
              sizeLabel: formatFileSize(f.sizeBytes),
              kind: 'stl' as const,
            })),
            ...shadePhotos.map((p) => ({
              filename: p.name,
              sizeLabel: formatFileSize(p.sizeBytes),
              kind: 'photo' as const,
            })),
          ];

    return {
      orderNumber: orderMeta.orderNumber,
      orderDate: orderMeta.orderDate,
      deliveryDate: formatIsoDateToFrench(estimatedDeliveryDate) || undefined,
      requestTypeLabel: requestTypeLabels[requestType],
      doctorName: fullName.trim(),
      clinicName: clinicName.trim() || undefined,
      phone: phone.trim(),
      email: email.trim() || undefined,
      patientName: patientName.trim() || undefined,
      shadeCode: shadeCode.trim() || undefined,
      selectedTeeth: sortedTeeth,
      bridgeLinks: pruneBridgeLinks(bridgeLinks, sortedTeeth),
      restorations,
      estimateItems:
        includeEstimate && estimate.length > 0
          ? estimate.map((e) => ({
              name: e.item.name,
              quantity: e.quantity,
              unitFormatted: formatMillimes(e.item.priceMillimes),
              subtotalFormatted: formatMillimes(e.item.priceMillimes * e.quantity),
            }))
          : undefined,
      estimateTotalFormatted:
        includeEstimate && estimate.length > 0 ? formatMillimes(estimateTotal) : undefined,
      attachments: attachmentList,
      notes: message.trim() || undefined,
    };
  };

  const handlePrintSlip = () => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    document.body.classList.add('printing-order-slip');
    window.setTimeout(() => {
      window.print();
    }, 60);
  };

  const currentSlipData = buildOrderSlipData();

  return (
    <section id="contact" className="relative bg-transparent py-20 lg:py-24">
      <SectionBackdrop variant="contact" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.1em] text-[#1F8286] uppercase">
            Contact & localisation
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#082A4E] sm:text-4xl [text-wrap:balance]">
            Échanger avec le laboratoire
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#4a5d70] sm:text-[15px]">
            Retrouvez-nous à Hammam-Sousse ou préparez votre fiche de demande pour nous la
            transmettre directement par e-mail ou par téléphone.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left column: verified lab coordinates */}
          <Reveal x={-16} y={12} className="space-y-6 lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border border-[#dce5ec] bg-white p-6 ddl-shadow-studio sm:p-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#082A4E] via-[#3BB0B5] to-[#E5C17B]"
              />
              <h3 className="pt-1 font-display text-base font-bold text-[#082a4e]">Coordonnées du laboratoire</h3>

              <div className="mt-6 space-y-5 divide-y divide-[#ebf1f5]">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#3BB0B5]/12 text-[#1f8286]">
                    <MapPin className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-[#66798c]">Adresse</p>
                    <p className="mt-1 text-sm font-medium text-[#152536]">
                      {LAB_INFO.addressLine}
                    </p>
                    <a
                      href={LAB_INFO.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1f8286] hover:text-[#082a4e] transition-colors"
                    >
                      <span>Ouvrir dans Google Maps</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 pt-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#3BB0B5]/12 text-[#1f8286]">
                    <Phone className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-[#66798c]">
                      Téléphone & WhatsApp · {LAB_INFO.ownerName}
                    </p>
                    <div className="mt-1 flex flex-col gap-1">
                      {LAB_INFO.phones.map((p) => (
                        <a
                          key={p.href}
                          href={p.href}
                          className="font-mono text-sm font-semibold tabular-nums text-[#082a4e] hover:text-[#1f8286] transition-colors"
                        >
                          {p.display}
                        </a>
                      ))}
                    </div>
                    <a
                      href={LAB_INFO.whatsapp.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1f8286] hover:text-[#082a4e] transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Écrire sur WhatsApp</span>
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 pt-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#3BB0B5]/12 text-[#1f8286]">
                    <Mail className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-[#66798c]">E-mail</p>
                    <a
                      href={`mailto:${LAB_INFO.email}`}
                      className="mt-1 block text-sm font-medium text-[#082a4e] hover:text-[#1f8286] transition-colors break-all"
                    >
                      {LAB_INFO.email}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Right column: doctor account + validated request form */}
          <Reveal x={16} y={12} delay={0.08} className="lg:col-span-7">
            <DoctorAccountCard />
            <div className="rounded-2xl border border-[#dce5ec] bg-white p-6 ddl-shadow-studio sm:p-8">
              {!authReady ? (
                <div className="flex items-center gap-2.5 py-6 text-sm text-[#66798c]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#1f8286]" aria-hidden="true" />
                  <span>Vérification de votre session…</span>
                </div>
              ) : !user ? (
                <div
                  data-testid="quote-auth-required"
                  className="flex flex-col items-start gap-4 py-4 sm:py-6"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#dce5ec] bg-[#f4f7f9] text-[#1f8286]">
                    <Lock className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-bold text-[#082a4e]">
                      Connexion requise pour demander un devis
                    </h3>
                    <p className="max-w-lg text-sm leading-relaxed text-[#4a5d70]">
                      Pour préparer et envoyer une demande de devis ou de travail au laboratoire,
                      veuillez d’abord vous connecter ou créer un compte dans l’espace praticien
                      ci-dessus.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const accountCard = document.getElementById('espace-praticien');
                      if (accountCard) {
                        accountCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }
                      window.setTimeout(() => {
                        const emailInput = document.getElementById('auth-email');
                        if (emailInput instanceof HTMLInputElement) {
                          emailInput.focus();
                        }
                      }, 320);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-[#082a4e] px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-[#0f3b69] transition-colors cursor-pointer"
                  >
                    <span>Se connecter / Créer un compte</span>
                  </button>
                </div>
              ) : (
              <AnimatePresence mode="wait">
              {submitStatus !== 'idle' ? (
                <motion.div
                  key="status-view"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: PRECISION_EASE }}
                  className="py-4"
                >
                  {submitStatus === 'sent' ? (
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <CheckCircle2
                          className="mt-0.5 h-6 w-6 shrink-0 text-[#1f8286]"
                          aria-hidden="true"
                        />
                        <div>
                          <h3 className="text-xl font-bold text-[#082a4e]">
                            Commande envoyée avec succès
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-[#4a5d70]">
                            Votre fiche de commande
                            {sentAttachments.length > 0
                              ? ` ainsi que vos ${sentAttachments.length} pièce(s) jointe(s)`
                              : ''}{' '}
                            a bien été transmise à{' '}
                            <strong className="text-[#082a4e]">{LAB_INFO.email}</strong>.
                          </p>
                        </div>
                      </div>

                      {sentAttachments.length > 0 && (
                        <div className="overflow-hidden rounded-lg border border-[#dce5ec] bg-[#f4f7f9]/80">
                          <div className="flex items-center gap-1.5 border-b border-[#dce5ec] px-3.5 py-2 text-xs font-semibold text-[#082a4e]">
                            <Paperclip className="h-3.5 w-3.5 text-[#1f8286]" aria-hidden="true" />
                            <span>
                              Pièces jointes envoyées dans l’e-mail ({sentAttachments.length})
                            </span>
                          </div>
                          <ul className="divide-y divide-[#ebf1f5] bg-white">
                            {sentAttachments.map((file, idx) => (
                              <li
                                key={`${file.filename}-${idx}`}
                                className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                              >
                                <span className="truncate font-medium text-[#152536]">
                                  {file.filename}
                                </span>
                                <span className="shrink-0 font-mono tabular-nums text-[#66798c]">
                                  {formatFileSize(file.size)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <AlertCircle
                          className="mt-0.5 h-6 w-6 shrink-0 text-amber-600"
                          aria-hidden="true"
                        />
                        <div>
                          <h3 className="text-xl font-bold text-[#082a4e]">
                            Envoi direct non abouti
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-[#4a5d70]">
                            {submitNotice ||
                              `L’envoi automatique vers ${LAB_INFO.email} n’a pas pu aboutir pour le moment.`}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mt-6">
                    <OrderSlipCard data={currentSlipData} />
                  </div>

                  {submitStatus === 'fallback' && (() => {
                    const summaryFilename = getOrderSummaryFilename();
                    const totalFilesCount = 1 + attachedEntries.length;

                    return (
                      <div className="mt-4 overflow-hidden rounded-lg border border-[#dce5ec] bg-[#f4f7f9]/80">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce5ec] px-3.5 py-2.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#082a4e]">
                            <Paperclip className="h-3.5 w-3.5 text-[#1f8286]" aria-hidden="true" />
                            <span>
                              {totalFilesCount}{' '}
                              {totalFilesCount > 1
                                ? 'fichiers prêts à partager'
                                : 'fichier prêt à partager'}
                            </span>
                          </span>

                          {totalFilesCount > 1 && (
                            <button
                              type="button"
                              onClick={handleDownloadAllFiles}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1f8286] hover:text-[#082a4e] transition-colors cursor-pointer"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Tout télécharger</span>
                            </button>
                          )}
                        </div>

                        <ul className="divide-y divide-[#ebf1f5] bg-white">
                          <li className="flex items-center justify-between gap-3 bg-[#3bb0b5]/[0.05] px-3.5 py-2 text-xs">
                            <div className="min-w-0 flex items-center gap-2">
                              <span className="truncate font-semibold text-[#082a4e]">
                                {summaryFilename}
                              </span>
                              <span className="shrink-0 text-[#1f8286]">Fiche créée</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const file = buildOrderSummaryFile();
                                handleDownloadFile(file, file.name);
                              }}
                              className="inline-flex shrink-0 items-center gap-1 rounded border border-[#dce5ec] bg-white px-2 py-1 font-medium text-[#082a4e] hover:bg-[#f4f7f9] transition-colors cursor-pointer"
                            >
                              <Download className="h-3 w-3 text-[#1f8286]" aria-hidden="true" />
                              <span>Télécharger</span>
                            </button>
                          </li>

                          {attachedEntries.map((entry) => (
                            <li
                              key={entry.id}
                              className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                            >
                              <div className="min-w-0 flex items-center gap-2">
                                <span className="truncate font-medium text-[#152536]">
                                  {entry.name}
                                </span>
                                <span className="shrink-0 font-mono tabular-nums text-[#66798c]">
                                  {formatFileSize(entry.sizeBytes)}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDownloadFile(entry.file, entry.name)}
                                className="inline-flex shrink-0 items-center gap-1 rounded border border-[#dce5ec] bg-white px-2 py-1 font-medium text-[#082a4e] hover:bg-[#f4f7f9] transition-colors cursor-pointer"
                              >
                                <Download className="h-3 w-3 text-[#1f8286]" aria-hidden="true" />
                                <span>Télécharger</span>
                              </button>
                            </li>
                          ))}
                        </ul>

                        <p className="border-t border-[#ebf1f5] px-3.5 py-2 text-[11px] leading-relaxed text-[#4a5d70]">
                          {canShareFiles
                            ? 'Cliquez sur « Partager fiche et pièces jointes » pour envoyer la fiche créée et vos fichiers directement via Gmail ou WhatsApp.'
                            : 'Les liens web Gmail et WhatsApp ne peuvent pas joindre automatiquement des fichiers : téléchargez la fiche et les pièces jointes ici puis glissez-les dans le message.'}
                        </p>

                        {shareError && (
                          <p className="px-3.5 pb-2.5 text-[11px] font-medium text-red-700">
                            {shareError}
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    {submitStatus === 'fallback' ? (
                      <>
                        {canShareFiles && (
                          <button
                            type="button"
                            onClick={() => void handleShareWithFiles()}
                            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1f8286] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#17696d] transition-colors cursor-pointer"
                          >
                            <Share2 className="h-4 w-4" aria-hidden="true" />
                            <span>
                              {attachedEntries.length > 0
                                ? 'Partager fiche et pièces jointes'
                                : 'Partager la fiche'}
                            </span>
                          </button>
                        )}

                        <a
                          href={buildGmailHref()}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={handleOpenGmailWithAttachments}
                          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#082a4e] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0f3b69] transition-colors"
                        >
                          <Mail className="h-4 w-4" aria-hidden="true" />
                          <span>Ouvrir dans Gmail</span>
                        </a>

                        <a
                          href={buildWhatsappHref()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 rounded-md border border-[#dce5ec] bg-white px-4 py-2.5 text-sm font-medium text-[#082a4e] hover:bg-[#f4f7f9] transition-colors"
                        >
                          <MessageCircle className="h-4 w-4 text-[#1f8286]" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>

                        <button
                          type="button"
                          onClick={handlePrintSlip}
                          className="inline-flex items-center justify-center gap-2 rounded-md border border-[#00a6c7] bg-[#e9f8fc] px-4 py-2.5 text-sm font-medium text-[#082a4e] hover:bg-[#d6f2f9] transition-colors cursor-pointer"
                        >
                          <Printer className="h-4 w-4 text-[#007a99]" aria-hidden="true" />
                          <span>Imprimer (11 × 15 cm)</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleCopySummary}
                          className="inline-flex items-center justify-center gap-2 rounded-md border border-[#dce5ec] bg-white px-4 py-2.5 text-sm font-medium text-[#082a4e] hover:bg-[#f4f7f9] transition-colors cursor-pointer"
                        >
                          <Copy className="h-4 w-4" aria-hidden="true" />
                          <span>{copiedSummary ? 'Récapitulatif copié' : 'Copier le texte'}</span>
                        </button>
                      </>
                    ) : (
                      <p className="text-sm font-medium text-[#1f8286]">
                        Merci pour votre confiance et votre précieuse collaboration.
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handleNewRequest}
                      className="ml-auto text-sm font-medium text-[#4a5d70] hover:text-[#082a4e] underline underline-offset-4 cursor-pointer"
                    >
                      {submitStatus === 'sent' ? 'Nouvelle commande' : 'Modifier la demande'}
                    </button>
                  </div>

                  {gmailOpenedNotice && (
                    <p className="mt-4 rounded-md border border-[#dce5ec] bg-[#3bb0b5]/[0.08] px-3.5 py-2.5 text-xs leading-relaxed text-[#082a4e]">
                      {gmailOpenedNotice}
                    </p>
                  )}
                </motion.div>
              ) : (
                <motion.form
                  key="form-view"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.26, ease: PRECISION_EASE }}
                  onSubmit={handleSubmit}
                  noValidate
                  className="space-y-5"
                >
                  <div>
                    <h3 className="text-lg font-bold text-[#082a4e]">
                      Demande de devis ou de travail
                    </h3>
                    <p className="mt-1 text-sm text-[#66798c]">
                      Les champs marqués d’un astérisque (*) sont requis.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-sm font-medium text-[#152536]"
                      >
                        Nom du praticien *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                        }}
                        placeholder="Dr. ..."
                        className={`mt-1.5 h-10 w-full rounded-md border bg-white px-3 text-sm text-[#152536] placeholder:text-[#8ea0b2] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30 ${
                          errors.fullName
                            ? 'border-red-600 focus:border-red-600'
                            : 'border-[#dce5ec] focus:border-[#082a4e]'
                        }`}
                      />
                      {errors.fullName && (
                        <p className="mt-1 text-xs font-medium text-red-700">{errors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block text-sm font-medium text-[#152536]"
                      >
                        Téléphone *
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                        onBlur={(e) => persistDoctorPhone(e.target.value)}
                        placeholder="Ex. 20 000 000"
                        className={`mt-1.5 h-10 w-full rounded-md border bg-white px-3 text-sm text-[#152536] placeholder:text-[#8ea0b2] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30 ${
                          errors.phone
                            ? 'border-red-600 focus:border-red-600'
                            : 'border-[#dce5ec] focus:border-[#082a4e]'
                        }`}
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs font-medium text-red-700">{errors.phone}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="contact-patient"
                          className="block text-sm font-medium text-[#152536]"
                        >
                          Nom du patient
                        </label>
                        <input
                          id="contact-patient"
                          type="text"
                          value={patientName}
                          onChange={(e) => setPatientName(e.target.value)}
                          placeholder="Ex. Nom ou initiales du patient"
                          className="mt-1.5 h-10 w-full rounded-md border border-[#dce5ec] bg-white px-3 text-sm text-[#152536] placeholder:text-[#8ea0b2] focus:border-[#082a4e] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="contact-type"
                          className="block text-sm font-medium text-[#152536]"
                        >
                          Objet de la demande
                        </label>
                        <select
                          id="contact-type"
                          value={requestType}
                          onChange={(e) => setRequestType(e.target.value as RequestType)}
                          className="mt-1.5 h-10 w-full rounded-md border border-[#dce5ec] bg-white px-3 text-sm text-[#152536] focus:border-[#082a4e] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30"
                        >
                          <option value="decouverte">
                            Offre de découverte (−50 % sur 1ère commande)
                          </option>
                          <option value="devis">Demande de devis</option>
                          <option value="empreinte">Envoi ou collecte d’empreinte</option>
                          <option value="reparation">Réparation / urgence</option>
                          <option value="renseignement">Renseignement technique</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="contact-delivery-date"
                          className="block text-sm font-medium text-[#152536]"
                        >
                          Date de livraison estimée
                        </label>
                        <input
                          id="contact-delivery-date"
                          type="date"
                          min={formatIsoDate(new Date())}
                          value={estimatedDeliveryDate}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setEstimatedDeliveryDate(nextVal);
                            if (isDeliveryDateBeforeOrderDate(nextVal, new Date())) {
                              setErrors((prev) => ({
                                ...prev,
                                deliveryDate:
                                  'La date de livraison ne peut pas être antérieure à la date du jour.',
                              }));
                            } else if (errors.deliveryDate) {
                              setErrors((prev) => ({ ...prev, deliveryDate: undefined }));
                            }
                          }}
                          className={`mt-1.5 h-10 w-full rounded-md border bg-white px-3 text-sm text-[#152536] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30 ${
                            errors.deliveryDate
                              ? 'border-red-600 focus:border-red-600'
                              : 'border-[#dce5ec] focus:border-[#082a4e]'
                          }`}
                        />
                        {errors.deliveryDate && (
                          <p className="mt-1 text-xs font-medium text-red-700">
                            {errors.deliveryDate}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <DentalChart
                    selectedTeeth={selectedTeeth}
                    onChange={(next) => {
                      setSelectedTeeth(next);
                      setToothRestorations((prev) => {
                        const allowed = new Set(next);
                        let changed = false;
                        const cleaned: Record<string, string> = {};
                        for (const [key, val] of Object.entries(prev)) {
                          if (allowed.has(key)) {
                            cleaned[key] = val;
                          } else {
                            changed = true;
                          }
                        }
                        return changed ? cleaned : prev;
                      });
                      setBridgeLinks((prev) => {
                        const pruned = pruneBridgeLinks(prev, next);
                        return pruned.length === prev.length ? prev : pruned;
                      });
                      if (next.length > 0 && errors.message) {
                        setErrors((prev) => ({ ...prev, message: undefined }));
                      }
                    }}
                    toothRestorations={toothRestorations}
                    onToothRestorationsChange={setToothRestorations}
                    bridgeLinks={bridgeLinks}
                    onBridgeLinksChange={setBridgeLinks}
                  />

                  <StlDropzone
                    files={stlFiles}
                    onChange={(next) => {
                      setStlFiles(next);
                      if (next.length > 0 && errors.message) {
                        setErrors((prev) => ({ ...prev, message: undefined }));
                      }
                    }}
                  />

                  <ShadePhotosDropzone
                    shadeCode={shadeCode}
                    onShadeCodeChange={(val) => {
                      setShadeCode(val);
                      if (val.trim() && errors.message) {
                        setErrors((prev) => ({ ...prev, message: undefined }));
                      }
                    }}
                    photos={shadePhotos}
                    onChange={(next) => {
                      setShadePhotos(next);
                      if (next.length > 0 && errors.message) {
                        setErrors((prev) => ({ ...prev, message: undefined }));
                      }
                    }}
                  />

                  {estimate.length > 0 && (
                    <div className="rounded-lg border border-[#dce5ec] bg-[#f4f7f9] p-4">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeEstimate}
                          onChange={(e) => setIncludeEstimate(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-[#dce5ec] accent-[#082a4e]"
                        />
                        <div className="min-w-0 flex-1 text-sm">
                          <span className="font-semibold text-[#082a4e]">
                            Joindre mon estimation ({estimate.reduce((s, e) => s + e.quantity, 0)}{' '}
                            éléments ·{' '}
                            <span className="font-mono tabular-nums">
                              {formatMillimes(estimateTotal)} DT
                            </span>
                            )
                          </span>
                          <p className="mt-1 text-xs text-[#4a5d70] truncate">
                            {estimate.map((e) => `${e.quantity}x ${e.item.name}`).join(', ')}
                          </p>
                          {estimate.some((e) => Boolean(e.item.imageUrl)) && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                              {estimate
                                .filter((e) => Boolean(e.item.imageUrl))
                                .slice(0, 6)
                                .map((e) => (
                                  <img
                                    key={e.item.id}
                                    src={e.item.imageUrl}
                                    alt={e.item.name}
                                    title={e.item.name}
                                    loading="lazy"
                                    className="h-9 w-9 rounded-md border border-[#dce5ec] bg-white object-cover"
                                  />
                                ))}
                              {estimate.filter((e) => Boolean(e.item.imageUrl)).length > 6 && (
                                <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-[#dce5ec] bg-white px-2 font-mono text-[11px] font-semibold tabular-nums text-[#082a4e]">
                                  +{estimate.filter((e) => Boolean(e.item.imageUrl)).length - 6}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </label>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-sm font-medium text-[#152536]"
                    >
                      Précisions cliniques / message{' '}
                      {!(includeEstimate && estimate.length > 0) &&
                        selectedTeeth.length === 0 &&
                        stlFiles.length === 0 &&
                        shadePhotos.length === 0 &&
                        !shadeCode.trim() &&
                        '*'}
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                      }}
                      placeholder="Teinte souhaitée, dents concernées, délai ou informations complémentaires..."
                      className={`mt-1.5 w-full rounded-md border bg-white px-3 py-2.5 text-sm text-[#152536] placeholder:text-[#8ea0b2] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30 ${
                        errors.message
                          ? 'border-red-600 focus:border-red-600'
                          : 'border-[#dce5ec] focus:border-[#082a4e]'
                      }`}
                    />
                    {errors.message && (
                      <p className="mt-1 text-xs font-medium text-red-700">{errors.message}</p>
                    )}
                  </div>

                  <motion.button
                    type="submit"
                    whileHover={{ y: -1.5 }}
                    whileTap={{ scale: 0.97 }}
                    transition={{ duration: 0.16, ease: PRECISION_EASE }}
                    disabled={isSubmitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#082a4e] px-5 py-3 text-sm font-medium text-white shadow-xs hover:bg-[#0f3b69] hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed transition-colors sm:w-auto cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3bb0b5] focus-visible:ring-offset-2"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Envoi en cours…</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" aria-hidden="true" />
                        <span>Envoyer la commande</span>
                      </>
                    )}
                  </motion.button>
                </motion.form>
              )}
              </AnimatePresence>
              )}
            </div>
          </Reveal>
        </div>
      </div>
      {submitStatus !== 'idle' &&
        printPortalTarget &&
        createPortal(<OrderSlipCard data={currentSlipData} forPrint />, printPortalTarget)}
    </section>
  );
}
