
"use client";

import { useEffect, useState, Suspense} from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Users,
  CalendarDays,
  LoaderCircle,
  Radio,
} from "lucide-react";

import { sessionsApi, CinemaSession } from "@/lib/api";

function formatDate(value: string | null) {
  if (!value) return "Não registrado";

  return new Date(value).toLocaleString("pt-BR", {
    dateStyle: "full",
    timeStyle: "short",
  });
}

function SessionDetailsContent() {
  const params = useParams<{ id: string }>();

  const [session, setSession] = useState<CinemaSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadSession() {
      try {
        const data = await sessionsApi.get(Number(params.id));
        setSession(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar a sessão."
        );
      } finally {
        setLoading(false);
      }
    }

    if (params.id) {
      void loadSession();
    }
  }, [params.id]);

  if (loading) {
    return (
      <div className="panel">
        <LoaderCircle size={25} className="animate-spin" />
        <p className="muted" style={{ marginTop: 12 }}>
          Carregando detalhes...
        </p>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="panel">
        <h1 className="panel-title">Sessão não encontrada</h1>
        <p className="muted" style={{ marginTop: 8 }}>
          {error || "Este registro não está disponível."}
        </p>

        <Link
          href="/historico"
          className="secondary-button"
          style={{ marginTop: 18 }}
        >
          <ArrowLeft size={16} />
          Voltar ao histórico
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{session.room_title}</h1>
          <p>Detalhes da sessão registrada.</p>
        </div>

        <Link href="/historico" className="secondary-button">
          <ArrowLeft size={16} />
          Voltar
        </Link>
      </div>

      <section className="panel" style={{ marginTop: 20 }}>
        <h2 className="panel-title">Informações da sessão</h2>

        <div style={{ display: "grid", gap: 18, marginTop: 18 }}>
          <div>
            <span className="stat-label">Código da sala</span>
            <p>{session.room_code}</p>
          </div>

          <div>
            <span className="stat-label">Tipo de sala</span>
            <p>
              {session.room_type === "instant"
                ? "Instantânea"
                : "Agendada"}
            </p>
          </div>

          <div>
            <span className="stat-label">Status</span>
            <p>
              {session.status === "active"
                ? "Em andamento"
                : "Finalizada"}
            </p>
          </div>

          <div>
            <Clock size={17} style={{ display: "inline", marginRight: 7 }} />
            <strong>Início</strong>
            <p className="muted" style={{ marginTop: 5 }}>
              {formatDate(session.started_at)}
            </p>
          </div>

          <div>
            <CalendarDays size={17} style={{ display: "inline", marginRight: 7 }} />
            <strong>Término</strong>
            <p className="muted" style={{ marginTop: 5 }}>
              {formatDate(session.finished_at)}
            </p>
          </div>
        </div>
      </section>

      <section className="panel" style={{ marginTop: 20 }}>
        <div style={{ display: "flex", gap: 9, alignItems: "center" }}>
          <Users size={19} />
          <h2 className="panel-title">Participantes convidados</h2>
        </div>

        {session.participants.length === 0 ? (
          <p className="muted" style={{ marginTop: 14 }}>
            Nenhum participante estava cadastrado nesta sessão.
          </p>
        ) : (
          <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
            {session.participants.map((participant) => (
              <div
                key={participant.id}
                style={{
                  padding: 12,
                  border: "1px solid var(--border-color, #333)",
                  borderRadius: 8,
                }}
              >
                {participant.friend_name}
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export default function SessionDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="panel">
          <p className="muted">Carregando detalhes da sessão...</p>
        </div>
      }
    >
      <SessionDetailsContent />
    </Suspense>
  );
}