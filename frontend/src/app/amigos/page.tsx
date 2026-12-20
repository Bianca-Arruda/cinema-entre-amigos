
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Users,
  LoaderCircle,
} from "lucide-react";

import {
  friendsApi,
  Friend,
  FriendData,
} from "@/lib/api";

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingFriend, setEditingFriend] = useState<Friend | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  const loadFriends = useCallback(async () => {
    try {
      setLoading(true);
      const data = await friendsApi.list();
      setFriends(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os amigos."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFriends();
  }, [loadFriends]);

  const filteredFriends = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return friends;

    return friends.filter(
      (friend) =>
        friend.name.toLowerCase().includes(term) ||
        friend.phone.toLowerCase().includes(term)
    );
  }, [friends, search]);

  function openCreateModal() {
    setEditingFriend(null);
    setName("");
    setPhone("");
    setError("");
    setModalOpen(true);
  }

  function openEditModal(friend: Friend) {
    setEditingFriend(friend);
    setName(friend.name);
    setPhone(friend.phone);
    setError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingFriend(null);
    setError("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const data: FriendData = {
      name: name.trim(),
      phone: phone.trim(),
    };

    if (data.name.length < 2) {
      setError("Informe um nome com pelo menos 2 caracteres.");
      return;
    }

    if (data.phone.length < 8) {
      setError("Informe um telefone válido.");
      return;
    }

    try {
      setSaving(true);

      if (editingFriend) {
        await friendsApi.update(editingFriend.id, data);
      } else {
        await friendsApi.create(data);
      }

      setModalOpen(false);
      setEditingFriend(null);

      await loadFriends();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar o amigo."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(friend: Friend) {
    const confirmed = window.confirm(
      `Deseja realmente excluir ${friend.name}?`
    );

    if (!confirmed) return;

    try {
      await friendsApi.delete(friend.id);

      setFriends((current) =>
        current.filter((item) => item.id !== friend.id)
      );
    } catch (err) {
      window.alert(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir o amigo."
      );
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Amigos</h1>
          <p>
            Gerencie as pessoas que participam das suas salas.
          </p>
        </div>

        <button className="primary-button" onClick={openCreateModal}>
          <Plus size={17} />
          Adicionar amigo
        </button>
      </div>

      <div className="friends-toolbar">
        <div>
          <div className="panel-title">Sua lista de amigos</div>
          <p className="muted" style={{ fontSize: 12, marginTop: 6 }}>
            {friends.length}{" "}
            {friends.length === 1 ? "pessoa cadastrada" : "pessoas cadastradas"}
          </p>
        </div>

        <div className="search-wrapper">
          <Search size={16} />

          <input
            className="search-input"
            type="text"
            placeholder="Buscar por nome ou telefone..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      <section className="panel">
        {loading ? (
          <div className="empty-state">
            <LoaderCircle
              size={25}
              className="animate-spin"
              style={{ margin: "0 auto 12px" }}
            />
            Carregando amigos...
          </div>
        ) : filteredFriends.length === 0 ? (
          <div className="empty-state">
            <Users
              size={30}
              style={{ margin: "0 auto 15px", opacity: 0.5 }}
            />

            <strong style={{ display: "block", color: "#f2f0f7" }}>
              {search
                ? "Nenhum amigo encontrado"
                : "Sua lista ainda está vazia"}
            </strong>

            <p style={{ marginTop: 8 }}>
              {search
                ? "Tente pesquisar utilizando outro nome ou telefone."
                : "Adicione seus amigos para começar a organizar suas salas."}
            </p>

            {!search && (
              <button
                className="primary-button"
                style={{ marginTop: 15 }}
                onClick={openCreateModal}
              >
                <Plus size={16} />
                Adicionar primeiro amigo
              </button>
            )}
          </div>
        ) : (
          <div className="friend-list">
            {filteredFriends.map((friend) => (
              <div className="friend-row" key={friend.id}>
                <div className="friend-info">
                  <div className="friend-initial">
                    {friend.name.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <div className="friend-name">{friend.name}</div>
                    <div className="friend-phone">{friend.phone}</div>
                  </div>
                </div>

                <div className="friend-actions">
                  <button
                    className="icon-button"
                    title="Editar amigo"
                    aria-label={`Editar ${friend.name}`}
                    onClick={() => openEditModal(friend)}
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    className="icon-button delete"
                    title="Excluir amigo"
                    aria-label={`Excluir ${friend.name}`}
                    onClick={() => handleDelete(friend)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {modalOpen && (
        <div
          className="modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="friend-modal-title"
          >
            <h2 id="friend-modal-title">
              {editingFriend ? "Editar amigo" : "Adicionar amigo"}
            </h2>

            <p className="modal-description">
              Informe o nome e o telefone para facilitar os convites.
            </p>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="friend-name">Nome ou apelido</label>

                <input
                  id="friend-name"
                  className="form-input"
                  type="text"
                  placeholder="Ex.: João"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label htmlFor="friend-phone">Telefone / WhatsApp</label>

                <input
                  id="friend-phone"
                  className="form-input"
                  type="tel"
                  placeholder="Ex.: 67999999999"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  maxLength={20}
                  required
                />
              </div>

              {error && (
                <p className="form-error">{error}</p>
              )}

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
                    : editingFriend
                      ? "Salvar alterações"
                      : "Cadastrar amigo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
