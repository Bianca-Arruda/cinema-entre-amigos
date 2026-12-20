
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Radio,
  CalendarDays,
  ArrowRight,
  History,
} from "lucide-react";

import {
  friendsApi,
  roomsApi,
  sessionsApi,
} from "@/lib/api";

export default function DashboardPage() {
  const [friendCount, setFriendCount] = useState<number | null>(null);
  const [activeRooms, setActiveRooms] = useState<number | null>(null);
  const [scheduledRooms, setScheduledRooms] = useState<number | null>(null);
  const [finishedSessions, setFinishedSessions] = useState<number | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [friends, rooms, sessions] = await Promise.all([
          friendsApi.list(),
          roomsApi.list(),
          sessionsApi.list(),
        ]);

        setFriendCount(friends.length);

        setActiveRooms(
          rooms.filter(
            (room) =>
              room.status === "waiting" ||
              room.status === "active"
          ).length
        );

        setScheduledRooms(
          rooms.filter((room) => room.status === "scheduled").length
        );

        setFinishedSessions(
          sessions.filter(
            (session) => session.status === "finished"
          ).length
        );
      } catch {
        setFriendCount(null);
        setActiveRooms(null);
        setScheduledRooms(null);
        setFinishedSessions(null);
      }
    }

    void loadDashboard();
  }, []);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Visão geral</h1>
          <p>
            Seu espaço para compartilhar momentos com amigos.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span className="stat-label">Amigos cadastrados</span>
            <Users size={19} color="#bca7ff" />
          </div>

          <div className="stat-value">
            {friendCount ?? "—"}
          </div>
        </div>

        <div className="stat-card">
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span className="stat-label">Salas disponíveis</span>
            <Radio size={19} color="#bca7ff" />
          </div>

          <div className="stat-value">
            {activeRooms ?? "—"}
          </div>
        </div>

        <div className="stat-card">
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span className="stat-label">Salas agendadas</span>
            <CalendarDays size={19} color="#bca7ff" />
          </div>

          <div className="stat-value">
            {scheduledRooms ?? "—"}
          </div>
        </div>

        <div className="stat-card">
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span className="stat-label">Sessões realizadas</span>
            <History size={19} color="#bca7ff" />
          </div>

          <div className="stat-value">
            {finishedSessions ?? "—"}
          </div>
        </div>
      </div>

      <section className="panel" style={{ marginTop: 22 }}>
        <h2 className="panel-title">Comece por aqui</h2>

        <p
          className="muted"
          style={{ fontSize: 13, lineHeight: 1.7, marginTop: 10 }}
        >
          Crie uma sala instantânea ou programe uma sessão para
          compartilhar uma transmissão com seus amigos.
        </p>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link
            href="/salas"
            className="primary-button"
            style={{ marginTop: 16 }}
          >
            Acessar salas
            <ArrowRight size={16} />
          </Link>

          <Link
            href="/amigos"
            className="secondary-button"
            style={{ marginTop: 16 }}
          >
            Gerenciar amigos
          </Link>

          <Link
            href="/historico"
            className="secondary-button"
            style={{ marginTop: 16 }}
          >
            <History size={16} />
            Ver histórico
          </Link>
        </div>
      </section>
    </>
  );
}
