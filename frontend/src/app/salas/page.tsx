
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Radio,
  CalendarDays,
  Pencil,
  Trash2,
  Copy,
  LoaderCircle,
  Users,
  X,
  MessageCircle,
  ExternalLink,
  Link as LinkIcon, 
  History,
} from "lucide-react";

import {
  friendsApi,
  roomsApi,
  Friend,
  Room,
  RoomData,
} from "@/lib/api";

import {
  getRoomLink,
  getInvitationMessage,
  getWhatsAppLink,
} from "@/lib/invitations";

type RoomType = "instant" | "scheduled";

function formatDate(value: string | null) {
  if (!value) return "Não agendada";

  return new Date(value).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function statusLabel(status: Room["status"]) {
  const labels = {
    waiting: "Aguardando anfitrião",
    scheduled: "Agendada",
    active: "Em andamento",
    finished: "Encerrada",
  };

  return labels[status];
}

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);

  const [title, setTitle] = useState("");
  const [roomType, setRoomType] = useState<RoomType>("instant");
  const [scheduledAt, setScheduledAt] = useState("");
  const [selectedFriends, setSelectedFriends] = useState<number[]>([]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [roomsData, friendsData] = await Promise.all([
        roomsApi.list(),
        friendsApi.list(),
      ]);

      setRooms(roomsData);
      setFriends(friendsData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar as salas."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function resetForm() {
    setTitle("");
    setRoomType("instant");
    setScheduledAt("");
    setSelectedFriends([]);
    setEditingRoom(null);
    setError("");
  }

  function openCreateModal(type: RoomType) {
    resetForm();
    setRoomType(type);
    setModalOpen(true);
  }

  function openEditModal(room: Room) {
    setEditingRoom(room);
    setTitle(room.title);
    setRoomType(room.room_type);

    setScheduledAt(
      room.scheduled_at
        ? (() => {
            const date = new Date(room.scheduled_at);
            const offset = date.getTimezoneOffset();
            const localDate = new Date(date.getTime() - offset * 60000);

            return localDate.toISOString().slice(0, 16);
          })()
        : ""
    );

    setSelectedFriends(room.participants.map((friend) => friend.id));
    setError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    resetForm();
  }

  function toggleFriend(friendId: number) {
    setSelectedFriends((current) =>
      current.includes(friendId)
        ? current.filter((id) => id !== friendId)
        : [...current, friendId]
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (title.trim().length < 2) {
      setError("Informe um nome para a sala.");
      return;
    }

    let dateToSend: string | null = null;

    if (roomType === "scheduled") {
      if (!scheduledAt) {
        setError("Informe a data e o horário do agendamento.");
        return;
      }

      const selectedDate = new Date(scheduledAt);

      if (selectedDate <= new Date()) {
        setError("Escolha uma data e horário futuros.");
        return;
      }

      dateToSend = selectedDate.toISOString();
    }

    const data: RoomData = {
      title: title.trim(),
      room_type: roomType,
      scheduled_at: dateToSend,
      friend_ids: selectedFriends,
    };

    try {
      setSaving(true);

      if (editingRoom) {
        await roomsApi.update(editingRoom.id, data);
      } else {
        await roomsApi.create(data);
      }

      setModalOpen(false);
      resetForm();

      await loadData();

      setNotice(
        editingRoom
          ? "Sala atualizada com sucesso."
          : "Sala criada com sucesso."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar a sala."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(room: Room) {
    const confirmed = window.confirm(
      `Deseja realmente excluir a sala "${room.title}"?`
    );

    if (!confirmed) return;

    try {
      await roomsApi.delete(room.id);

      setRooms((current) =>
        current.filter((item) => item.id !== room.id)
      );

      setNotice("Sala excluída com sucesso.");
    } catch (err) {
      window.alert(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir a sala."
      );
    }
  }

  async function copyText(value: string, successMessage: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(successMessage);
    } catch {
      setError("Não foi possível copiar. Verifique as permissões do navegador.");
    }
  }

  function shareOnWhatsApp(room: Room, friend?: Friend) {
    const message = friend
      ? `Olá, ${friend.name}! ${getInvitationMessage(room)}`
      : getInvitationMessage(room);

    const link = friend
      ? getWhatsAppLink(friend.phone, message)
      : `https://wa.me/?text=${encodeURIComponent(message)}`;

    window.open(link, "_blank", "noopener,noreferrer");
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Salas</h1>
          <p>
            Crie espaços para compartilhar transmissões com seus amigos.
          </p>
        </div>

        <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
          <Link
            href="/historico"
            className="secondary-button"
          >
            <History size={16} />
            Histórico
          </Link>
          <button
            className="secondary-button"
            onClick={() => openCreateModal("scheduled")}
          >
            <CalendarDays size={16} />
            Agendar sala
          </button>

          <button
            className="primary-button"
            onClick={() => openCreateModal("instant")}
          >
            <Plus size={17} />
            Criar sala
          </button>
        </div>
      </div>

      {error && !modalOpen && (
        <div
          className="panel"
          style={{ marginBottom: 15, color: "#f29ba3" }}
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          className="panel"
          style={{ marginBottom: 15, color: "#a9d9ba" }}
        >
          {notice}
        </div>
      )}

      <section className="panel">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 20,
          }}
        >
          <div>
            <h2 className="panel-title">Suas salas</h2>

            <p className="muted" style={{ fontSize: 12, marginTop: 6 }}>
              {rooms.length}{" "}
              {rooms.length === 1 ? "sala criada" : "salas criadas"}
            </p>
          </div>

          <Radio size={20} color="#bca7ff" />
        </div>

        {loading ? (
          <div className="empty-state">
            <LoaderCircle
              size={25}
              className="animate-spin"
              style={{ margin: "0 auto 12px" }}
            />
            Carregando salas...
          </div>
        ) : rooms.length === 0 ? (
          <div className="empty-state">
            <Radio
              size={30}
              style={{ margin: "0 auto 15px", opacity: 0.5 }}
            />

            <strong style={{ display: "block", color: "#f2f0f7" }}>
              Nenhuma sala criada
            </strong>

            <p style={{ marginTop: 8 }}>
              Crie uma sala instantânea ou agende uma sessão.
            </p>
          </div>
        ) : (
          <div className="room-list">
            {rooms.map((room) => {
              const roomLink = getRoomLink(room);

              return (
                <article
                  key={room.id}
                  style={{
                    padding: "19px 0",
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 15,
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{ margin: 0, fontSize: 14 }}>
                        {room.title}
                      </h3>

                      <div
                        className="muted"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: 12,
                          fontSize: 11,
                          marginTop: 10,
                        }}
                      >
                        <span>
                          {room.room_type === "instant"
                            ? "Sala instantânea"
                            : "Sala agendada"}
                        </span>

                        <span>{statusLabel(room.status)}</span>

                        {room.room_type === "scheduled" && (
                          <span>{formatDate(room.scheduled_at)}</span>
                        )}
                      </div>
                    </div>

                    <div className="friend-actions">
                      <button
                        className="icon-button"
                        title="Editar sala"
                        aria-label="Editar sala"
                        onClick={() => openEditModal(room)}
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        className="icon-button delete"
                        title="Excluir sala"
                        aria-label="Excluir sala"
                        onClick={() => void handleDelete(room)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      marginTop: 15,
                      flexWrap: "wrap",
                    }}
                  >
                    <Users size={15} color="#92919e" />

                    <span className="muted" style={{ fontSize: 11 }}>
                      {room.participants.length === 0
                        ? "Nenhum participante selecionado"
                        : `${room.participants.length} participante(s):`}
                    </span>

                    {room.participants.map((friend) => (
                      <span
                        key={friend.id}
                        style={{
                          fontSize: 11,
                          color: "#c6b5ff",
                          background: "#302747",
                          padding: "5px 9px",
                          borderRadius: 5,
                        }}
                      >
                        {friend.name}
                      </span>
                    ))}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 8,
                      marginTop: 17,
                    }}
                  >
                    <button
                      className="secondary-button"
                      onClick={() =>
                        void copyText(
                          roomLink,
                          "Link da sala copiado."
                        )
                      }
                    >
                      <LinkIcon size={15} />
                      Copiar link
                    </button>

                    <button
                      className="secondary-button"
                      onClick={() => shareOnWhatsApp(room)}
                    >
                      <MessageCircle size={15} />
                      Compartilhar no WhatsApp
                    </button>

                    <button
                      className="secondary-button"
                      onClick={() =>
                        window.open(
                          roomLink,
                          "_blank",
                          "noopener,noreferrer"
                        )
                      }
                    >
                      <ExternalLink size={15} />
                      Abrir sala
                    </button>
                  </div>

                  {room.participants.length > 0 && (
                    <div style={{ marginTop: 16 }}>
                      <div
                        className="muted"
                        style={{ fontSize: 11, marginBottom: 9 }}
                      >
                        Convites individuais
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 8,
                        }}
                      >
                        {room.participants.map((friend) => (
                          <button
                            key={friend.id}
                            className="secondary-button"
                            style={{ minHeight: 34, fontSize: 11 }}
                            onClick={() => shareOnWhatsApp(room, friend)}
                          >
                            <MessageCircle size={14} />
                            {friend.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div
                    className="muted"
                    style={{ fontSize: 10, marginTop: 12 }}
                  >
                    Código: {room.room_code}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 500 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 15,
              }}
            >
              <h2>{editingRoom ? "Editar sala" : "Nova sala"}</h2>

              <button
                type="button"
                className="icon-button"
                aria-label="Fechar"
                onClick={closeModal}
                disabled={saving}
              >
                <X size={17} />
              </button>
            </div>

            <p className="modal-description">
              Defina as informações e escolha quem deseja convidar.
              Você poderá alterar os participantes depois.
            </p>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="room-title">Nome da sala</label>

                <input
                  id="room-title"
                  className="form-input"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Ex.: Sessão de sábado"
                  maxLength={120}
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label>Tipo de sala</label>

                <div style={{ display: "flex", gap: 9 }}>
                  <button
                    type="button"
                    className={
                      roomType === "instant"
                        ? "primary-button"
                        : "secondary-button"
                    }
                    onClick={() => {
                      setRoomType("instant");
                      setScheduledAt("");
                    }}
                    style={{ flex: 1 }}
                  >
                    <Radio size={15} />
                    Instantânea
                  </button>

                  <button
                    type="button"
                    className={
                      roomType === "scheduled"
                        ? "primary-button"
                        : "secondary-button"
                    }
                    onClick={() => setRoomType("scheduled")}
                    style={{ flex: 1 }}
                  >
                    <CalendarDays size={15} />
                    Agendada
                  </button>
                </div>
              </div>

              {roomType === "scheduled" && (
                <div className="form-group">
                  <label htmlFor="scheduled-at">Data e horário</label>

                  <input
                    id="scheduled-at"
                    className="form-input"
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(event) => setScheduledAt(event.target.value)}
                    min={(() => {
                      const now = new Date();
                      const offset = now.getTimezoneOffset();
                      const localNow = new Date(now.getTime() - offset * 60000);

                      return localNow.toISOString().slice(0, 16);
                    })()}
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label>Participantes</label>

                {friends.length === 0 ? (
                  <p className="muted" style={{ fontSize: 12 }}>
                    Você ainda não cadastrou amigos. É possível criar a sala
                    sem participantes e adicioná-los depois.
                  </p>
                ) : (
                  <div
                    style={{
                      maxHeight: 180,
                      overflowY: "auto",
                      border: "1px solid var(--border)",
                      borderRadius: 6,
                      padding: 8,
                    }}
                  >
                    {friends.map((friend) => (
                      <label
                        key={friend.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          padding: 9,
                          cursor: "pointer",
                          fontSize: 12,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedFriends.includes(friend.id)}
                          onChange={() => toggleFriend(friend.id)}
                        />

                        <span>{friend.name}</span>

                        <span className="muted" style={{ marginLeft: "auto" }}>
                          {friend.phone}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                <span className="muted" style={{ fontSize: 10 }}>
                  {selectedFriends.length} amigo(s) selecionado(s)
                </span>
              </div>

              {error && <p className="form-error">{error}</p>}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving && (
                    <LoaderCircle size={15} className="animate-spin" />
                  )}

                  {saving
                    ? "Salvando..."
                    : editingRoom
                      ? "Salvar alterações"
                      : "Criar sala"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
