
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  History,
  Clock,
  Users,
  Trash2,
  Eye,
  LoaderCircle,
  Radio,
} from "lucide-react";

import { sessionsApi, CinemaSession } from "@/lib/api";

function formatDate(value: string | null) {
  if (!value) return "Não registrado";

  return new Date(value).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default function HistoryPage() {
  const [sessions, setSessions] = useState<CinemaSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const loadSessions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await sessionsApi.list();
      setSessions(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar o histórico."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  async function handleDelete(id: number) {
    const confirmed = window.confirm(
      "Deseja realmente excluir esta sessão do histórico?"
    );

    if (!confirmed) return;

    try {
      setActionError("");

      await sessionsApi.delete(id);

      setSessions((current) =>
        current.filter((session) => session.id !== id)
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir a sessão."
      );
    }
  }

  async function handleClear() {
    const confirmed = window.confirm(
      "Deseja apagar todo o histórico de sessões finalizadas? Esta ação não poderá ser desfeita."
    );

    if (!confirmed) return;

    try {
      setActionError("");

      await sessionsApi.clear();

      setSessions((current) =>
        current.filter((session) => session.status === "active")
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível limpar o histórico."
      );
    }
  }

  const finishedSessions = sessions.filter(
    (session) => session.status === "finished"
  );

  if (loading) {
    return (
      <div className="panel">
        <LoaderCircle className="animate-spin" size={25} />
        <p className="muted" style={{ marginTop: 12 }}>
          Carregando histórico...
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Histórico de sessões</h1>
          <p>
            Consulte as transmissões realizadas e seus participantes.
          </p>
        </div>

        {finishedSessions.length > 0 && (
          <button
            type="button"
            className="secondary-button"
            onClick={() => void handleClear()}
          >
            <Trash2 size={16} />
            Limpar histórico
          </button>
        )}
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Sessões realizadas</span>
          <div className="stat-value">
            {finishedSessions.length}
          </div>
        </div>

        <div className="stat-card">
          <span className="stat-label">Sessões em andamento</span>
          <div className="stat-value">
            {sessions.filter(
              (session) => session.status === "active"
            ).length}
          </div>
        </div>
      </div>

      {error && (
        <div className="form-error" style={{ marginTop: 20 }}>
          {error}
          <button
            type="button"
            className="secondary-button"
            onClick={() => void loadSessions()}
            style={{ marginLeft: 10 }}
          >
            Tentar novamente
          </button>
        </div>
      )}

      {actionError && (
        <div className="form-error" style={{ marginTop: 20 }}>
          {actionError}
        </div>
      )}

      {!error && sessions.length === 0 && (
        <section className="panel" style={{ marginTop: 22 }}>
          <History size={32} color="#bca7ff" />

          <h2 className="panel-title" style={{ marginTop: 14 }}>
            Nenhuma sessão registrada
          </h2>

          <p className="muted" style={{ marginTop: 8 }}>
            Quando uma transmissão for iniciada e encerrada,
            ela aparecerá aqui.
          </p>
        </section>
      )}

      <div style={{ display: "grid", gap: 14, marginTop: 22 }}>
        {sessions.map((session) => (
          <article
            key={session.id}
            className="panel"
            style={{ display: "grid", gap: 14 }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <div>
                <h2 className="panel-title">
                  {session.room_title}
                </h2>

                <p className="muted" style={{ marginTop: 5 }}>
                  Código: {session.room_code}
                </p>
              </div>

              <span className="status-badge">
                {session.status === "active"
                  ? "Em andamento"
                  : "Finalizada"}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                gap: 18,
                flexWrap: "wrap",
              }}
            >
              <div className="muted">
                <Clock size={15} style={{ display: "inline", marginRight: 6 }} />
                Início: {formatDate(session.started_at)}
              </div>

              <div className="muted">
                <Radio size={15} style={{ display: "inline", marginRight: 6 }} />
                Término: {formatDate(session.finished_at)}
              </div>

              <div className="muted">
                <Users size={15} style={{ display: "inline", marginRight: 6 }} />
                {session.participants.length} convidado(s)
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <Link
                href={`/historico/${session.id}`}
                className="secondary-button"
              >
                <Eye size={16} />
                Ver detalhes
              </Link>

              {session.status === "finished" && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => void handleDelete(session.id)}
                >
                  <Trash2 size={16} />
                  Excluir
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
