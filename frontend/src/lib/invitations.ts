
import type { Room } from "@/lib/api";

export function getRoomLink(room: Room): string {
  if (typeof window === "undefined") {
    return "";
  }

  return `${window.location.origin}/sala/${encodeURIComponent(
    room.room_code
  )}`;
}

export function getInvitationMessage(room: Room): string {
  const link = getRoomLink(room);

  const schedule =
    room.room_type === "scheduled" && room.scheduled_at
      ? `\nData e horário: ${new Date(
          room.scheduled_at
        ).toLocaleString("pt-BR", {
          dateStyle: "short",
          timeStyle: "short",
        })}`
      : "\nSala criada para acesso instantâneo.";

  return (
    `Olá! Você foi convidado(a) para participar da sala "${room.title}".` +
    schedule +
    `\n\nAcesse pelo link:\n${link}`
  );
}

export function getWhatsAppLink(
  phone: string,
  message: string
): string {
  const normalizedPhone = phone.replace(/\D/g, "");

  const internationalPhone = normalizedPhone.startsWith("55")
    ? normalizedPhone
    : `55${normalizedPhone}`;

  return `https://wa.me/${internationalPhone}?text=${encodeURIComponent(
    message
  )}`;
}
