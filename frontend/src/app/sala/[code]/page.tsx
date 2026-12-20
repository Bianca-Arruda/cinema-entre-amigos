
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  Suspense,
} from "react";
import { useParams } from "next/navigation";
import {
  CalendarDays,
  Users,
  Radio,
  LoaderCircle,
  Clapperboard,
  Clock,
  MonitorUp,
  MonitorStop,
  Volume2,
  VolumeX,
  Wifi,
  MessageCircle,
  Send,
  LockKeyhole,
} from "lucide-react";

import { roomsApi, hostAccess, type Room } from "@/lib/api";
import { getPreferences } from "@/lib/preferences";

interface SignalMessage {
  type: string;
  message?: string;
  viewer_id?: string;
  target_id?: string;
  host_connected?: boolean;
  description?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

interface ChatMessage {
  id: string;
  type: "chat-message";
  sender: "host" | "viewer";
  sender_name: string;
  content: string;
  sent_at: string;
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

const WS_URL = API_URL
  .replace(/^http/, "ws")
  .replace(/\/api\/?$/, "");

function formatDate(value: string | null) {
  if (!value) return "";

  return new Date(value).toLocaleString("pt-BR", {
    dateStyle: "full",
    timeStyle: "short",
  });
}

function createPeerConnection() {
  return new RTCPeerConnection({
    iceServers: [
      {
        urls: "stun:stun.l.google.com:19302",
      },
    ],
  });
}

function PublicRoomContent() {
  const params = useParams<{ code: string }>();
  const code = params.code;

  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [role, setRole] = useState<"host" | "viewer" | null>(null);

  const [hostAccessEnabled, setHostAccessEnabled] = useState(false);

  const [connectionStatus, setConnectionStatus] = useState(
    "Aguardando entrada na sala."
  );

  const [streaming, setStreaming] = useState(false);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(
    null
  );
  const [hasAudio, setHasAudio] = useState(false);
  const [actionError, setActionError] = useState("");

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatError, setChatError] = useState("");

  const socketRef = useRef<WebSocket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const peerConnectionsRef = useRef(
    new Map<string, RTCPeerConnection>()
  );

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    async function loadRoom() {
      try {
        setLoading(true);
        setError("");

        const data = await roomsApi.getByCode(code);
        setRoom(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Não foi possível encontrar esta sala."
        );
      } finally {
        setLoading(false);
      }
    }

    if (code) {
      void loadRoom();
    }
  }, [code]);

  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
  }, [streaming, role]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  const sendSignal = useCallback((message: object) => {
    const socket = socketRef.current;

    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }, []);

  const closePeerConnections = useCallback(() => {
    peerConnectionsRef.current.forEach((connection) => {
      connection.close();
    });

    peerConnectionsRef.current.clear();
  }, []);

  const sendChatMessage = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      const content = chatInput.trim();

      if (!content) return;

      if (content.length > 1000) {
        setChatError("A mensagem deve ter no máximo 1.000 caracteres.");
        return;
      }

      const socket = socketRef.current;

      if (!socket || socket.readyState !== WebSocket.OPEN) {
        setChatError("Você não está conectado à sala.");
        return;
      }

      socket.send(
        JSON.stringify({
          type: "chat-message",
          content,
        })
      );

      setChatInput("");
      setChatError("");
    },
    [chatInput]
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [chatMessages]);

  const stopSession = useCallback(() => {
    const socket = socketRef.current;

    if (socket) {
      socket.close();
      socketRef.current = null;
    }

    closePeerConnections();

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        track.stop();
      });

      localStreamRef.current = null;
    }

    setRemoteStream(null);
    setStreaming(false);
    setHasAudio(false);
    setRole(null);
    setChatMessages([]);
    setChatInput("");
    setChatError("");
    setConnectionStatus("Transmissão encerrada.");
  }, [closePeerConnections]);

  useEffect(() => {
    return () => {
      socketRef.current?.close();

      peerConnectionsRef.current.forEach((connection) => {
        connection.close();
      });

      localStreamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });
    };
  }, []);

  const enterHostAccess = useCallback(() => {
    setActionError("");

    const password = window.prompt(
      "Digite a senha de anfitrião para acessar os controles da transmissão:"
    )?.trim();

    if (!password) {
      setActionError("A senha de anfitrião é necessária.");
      return;
    }

    hostAccess.setPassword(password);
    setHostAccessEnabled(true);
  }, []);

  const createHostConnection = useCallback(
    async (viewerId: string) => {
      const socket = socketRef.current;
      const localStream = localStreamRef.current;

      if (!socket || !localStream) return;

      const existing = peerConnectionsRef.current.get(viewerId);

      if (existing) {
        existing.close();
        peerConnectionsRef.current.delete(viewerId);
      }

      const peerConnection = createPeerConnection();

      peerConnectionsRef.current.set(viewerId, peerConnection);

      localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, localStream);
      });

      peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal({
            type: "ice-candidate",
            target_id: viewerId,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      peerConnection.onconnectionstatechange = () => {
        if (peerConnection.connectionState === "connected") {
          setConnectionStatus("Espectador conectado à transmissão.");
        }
      };

      const offer = await peerConnection.createOffer();

      await peerConnection.setLocalDescription(offer);

      sendSignal({
        type: "offer",
        target_id: viewerId,
        description: peerConnection.localDescription,
      });
    },
    [sendSignal]
  );

  const startBroadcast = useCallback(async () => {
    try {
      setActionError("");

      const hostPassword = hostAccess.getPassword();

      if (!hostAccessEnabled || !hostPassword) {
        setHostAccessEnabled(false);
        setActionError("Entre novamente no acesso do anfitrião.");
        return;
      }

      if (!navigator.mediaDevices?.getDisplayMedia) {
        throw new Error(
          "Seu navegador não permite compartilhar a tela neste ambiente."
        );
      }

      const preferences = getPreferences();

      const qualitySettings = {
        low: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 15 },
        },
        medium: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 30 },
        },
        high: {
          width: { ideal: 2560 },
          height: { ideal: 1440 },
          frameRate: { ideal: 30 },
        },
      };

      const mediaStream =
        await navigator.mediaDevices.getDisplayMedia({
          video: qualitySettings[preferences.streamQuality],
          audio: preferences.enableAudio,
        });

      localStreamRef.current = mediaStream;

      setHasAudio(mediaStream.getAudioTracks().length > 0);
      setStreaming(true);
      setRole("host");
      setConnectionStatus("Validando acesso do anfitrião...");

      const socket = new WebSocket(
        `${WS_URL}/ws/rooms/${encodeURIComponent(code)}`
      );

      socketRef.current = socket;

      socket.onopen = () => {
        socket.send(
          JSON.stringify({
            role: "host",
            host_password: hostPassword,
          })
        );
      };

      socket.onmessage = async (event) => {
        const message = JSON.parse(event.data) as SignalMessage & {
          messages?: ChatMessage[];
          content?: string;
          sender?: "host" | "viewer";
          sender_name?: string;
          sent_at?: string;
          id?: string;
        };

        try {
          if (message.type === "chat-history") {
            setChatMessages(message.messages || []);
            return;
          }

          if (message.type === "chat-message") {
            setChatMessages((current) => [
              ...current,
              message as ChatMessage,
            ]);
            return;
          }

          if (message.type === "error") {
            hostAccess.clearPassword();
            setHostAccessEnabled(false);

            setActionError(
              message.message || "Erro na conexão."
            );

            stopSession();
            return;
          }

          if (message.type === "host-ready") {
            setConnectionStatus(
              "Transmitindo. Aguardando espectadores."
            );
          }

          if (
            message.type === "viewer-joined" &&
            message.viewer_id
          ) {
            await createHostConnection(message.viewer_id);
          }

          if (
            message.type === "answer" &&
            message.viewer_id &&
            message.description
          ) {
            const peerConnection =
              peerConnectionsRef.current.get(message.viewer_id);

            if (peerConnection) {
              await peerConnection.setRemoteDescription(
                message.description
              );
            }
          }

          if (
            message.type === "ice-candidate" &&
            message.viewer_id &&
            message.candidate
          ) {
            const peerConnection =
              peerConnectionsRef.current.get(message.viewer_id);

            if (peerConnection) {
              await peerConnection.addIceCandidate(
                new RTCIceCandidate(message.candidate)
              );
            }
          }

          if (
            message.type === "viewer-left" &&
            message.viewer_id
          ) {
            const peerConnection =
              peerConnectionsRef.current.get(message.viewer_id);

            peerConnection?.close();

            peerConnectionsRef.current.delete(message.viewer_id);
          }
        } catch {
          setActionError(
            "Ocorreu um erro ao estabelecer a conexão com um espectador."
          );
        }
      };

      socket.onerror = () => {
        setActionError(
          "Não foi possível conectar ao servidor de transmissão."
        );
      };

      socket.onclose = () => {
        if (socketRef.current === socket) {
          setConnectionStatus("Conexão encerrada.");
        }
      };

      const videoTrack = mediaStream.getVideoTracks()[0];

      if (videoTrack) {
        videoTrack.onended = () => {
          stopSession();
        };
      }
    } catch (err) {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          track.stop();
        });

        localStreamRef.current = null;
      }

      setStreaming(false);
      setRole(null);

      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível iniciar a transmissão."
      );
    }
  }, [
    code,
    createHostConnection,
    hostAccessEnabled,
    stopSession,
  ]);

  const joinBroadcast = useCallback(() => {
    setActionError("");
    setHostAccessEnabled(false);
    setRole("viewer");
    setConnectionStatus("Conectando à transmissão...");

    const viewerId = crypto.randomUUID();

    const socket = new WebSocket(
      `${WS_URL}/ws/rooms/${encodeURIComponent(code)}`
    );

    socketRef.current = socket;

    socket.onopen = () => {
      socket.send(
        JSON.stringify({
          role: "viewer",
          viewer_id: viewerId,
        })
      );
    };

    socket.onmessage = async (event) => {
      const message = JSON.parse(event.data) as SignalMessage & {
        messages?: ChatMessage[];
        content?: string;
        sender?: "host" | "viewer";
        sender_name?: string;
        sent_at?: string;
        id?: string;
      };

      try {
        if (message.type === "chat-history") {
          setChatMessages(message.messages || []);
          return;
        }

        if (message.type === "chat-message") {
          setChatMessages((current) => [
            ...current,
            message as ChatMessage,
          ]);
          return;
        }

        if (message.type === "error") {
          setActionError(
            message.message || "Erro na conexão."
          );

          stopSession();
          return;
        }

        if (message.type === "viewer-ready") {
          setConnectionStatus(
            message.host_connected
              ? "Aguardando a transmissão..."
              : "Aguardando o anfitrião iniciar a transmissão."
          );
        }

        if (
          message.type === "offer" &&
          message.description
        ) {
          const peerConnection = createPeerConnection();

          peerConnectionsRef.current.set("host", peerConnection);

          peerConnection.onicecandidate = (iceEvent) => {
            if (iceEvent.candidate) {
              sendSignal({
                type: "ice-candidate",
                candidate: iceEvent.candidate.toJSON(),
              });
            }
          };

          peerConnection.ontrack = (trackEvent) => {
            const stream =
              trackEvent.streams[0] ||
              new MediaStream([trackEvent.track]);

            setRemoteStream(stream);
            setConnectionStatus("Assistindo à transmissão.");
          };

          peerConnection.onconnectionstatechange = () => {
            if (peerConnection.connectionState === "failed") {
              setConnectionStatus(
                "Não foi possível estabelecer a conexão."
              );
            }
          };

          await peerConnection.setRemoteDescription(
            message.description
          );

          const answer = await peerConnection.createAnswer();

          await peerConnection.setLocalDescription(answer);

          sendSignal({
            type: "answer",
            description: peerConnection.localDescription,
          });
        }

        if (
          message.type === "ice-candidate" &&
          message.candidate
        ) {
          const peerConnection =
            peerConnectionsRef.current.get("host");

          if (peerConnection) {
            await peerConnection.addIceCandidate(
              new RTCIceCandidate(message.candidate)
            );
          }
        }

        if (message.type === "host-left") {
          setConnectionStatus(
            "O anfitrião encerrou a transmissão."
          );

          setRemoteStream(null);
          closePeerConnections();
        }
      } catch {
        setActionError(
          "Ocorreu um erro ao receber a transmissão."
        );
      }
    };

    socket.onerror = () => {
      setActionError(
        "Não foi possível conectar ao servidor de transmissão."
      );
    };

    socket.onclose = () => {
      if (socketRef.current === socket) {
        setConnectionStatus("Conexão encerrada.");
      }
    };
  }, [code, closePeerConnections, sendSignal, stopSession]);

  if (loading) {
    return (
      <main className="public-room-page">
        <div className="public-room-card">
          <LoaderCircle
            size={28}
            className="animate-spin"
            style={{ margin: "0 auto 15px" }}
          />

          <p className="muted">Carregando sala...</p>
        </div>
      </main>
    );
  }

  if (error || !room) {
    return (
      <main className="public-room-page">
        <div className="public-room-card">
          <h1>Sala não encontrada</h1>

          <p className="muted">
            {error || "Verifique se o link recebido está correto."}
          </p>

          <a
            href="/"
            className="primary-button"
            style={{ marginTop: 20 }}
          >
            Ir para o início
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="public-room-page">
      <div className="public-room-card">
        <div className="public-room-brand">
          <div className="brand-icon">
            <Clapperboard size={22} />
          </div>

          <div>
            <strong>Cinema</strong>
            <span>ENTRE AMIGOS</span>
          </div>
        </div>

        <div className="public-room-divider" />

        <div className="public-room-icon">
          <Radio size={28} />
        </div>

        <span className="public-room-label">
          SALA DE TRANSMISSÃO
        </span>

        <h1>{room.title}</h1>

        <p className="muted">
          Compartilhe uma sessão de cinema com seus amigos.
        </p>

        <div className="public-room-details">
          <div>
            {room.room_type === "scheduled" ? (
              <CalendarDays size={18} />
            ) : (
              <Radio size={18} />
            )}

            <span>
              {room.room_type === "scheduled"
                ? "Sala agendada"
                : "Sala instantânea"}
            </span>
          </div>

          {room.scheduled_at && (
            <div>
              <Clock size={18} />
              <span>{formatDate(room.scheduled_at)}</span>
            </div>
          )}

          <div>
            <Users size={18} />
            <span>
              {room.participants.length} participante(s) cadastrado(s)
            </span>
          </div>
        </div>

        {room.participants.length > 0 && (
          <div className="public-room-participants">
            <strong>Participantes convidados</strong>

            {room.participants.map((friend) => (
              <div key={friend.id}>
                <span>{friend.name}</span>
              </div>
            ))}
          </div>
        )}

        <div className="transmission-panel">
          <div className="transmission-status">
            <Wifi size={17} />
            <span>{connectionStatus}</span>
          </div>

          {role === "host" && (
            <div className="transmission-video-wrapper">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
              />

              <span className="transmission-video-label">
                Sua transmissão
              </span>
            </div>
          )}

          {role === "viewer" && (
            <div className="transmission-video-wrapper">
              {remoteStream ? (
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  controls
                />
              ) : (
                <div className="transmission-placeholder">
                  <MonitorUp size={36} />
                  <span>Aguardando a transmissão...</span>
                </div>
              )}
            </div>
          )}

          {role === "host" && (
            <div className="transmission-audio-status">
              {hasAudio ? (
                <>
                  <Volume2 size={17} />
                  Áudio da aba disponível
                </>
              ) : (
                <>
                  <VolumeX size={17} />
                  Nenhuma faixa de áudio foi capturada
                </>
              )}
            </div>
          )}

          {actionError && (
            <div className="form-error transmission-error">
              {actionError}
            </div>
          )}

          {!role && (
            <div className="transmission-actions">
              {!hostAccessEnabled ? (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={enterHostAccess}
                >
                  <LockKeyhole size={18} />
                  Acesso do anfitrião
                </button>
              ) : (
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => void startBroadcast()}
                >
                  <MonitorUp size={18} />
                  Iniciar transmissão
                </button>
              )}

              <button
                type="button"
                className="secondary-button"
                onClick={joinBroadcast}
              >
                <Radio size={18} />
                Assistir à transmissão
              </button>
            </div>
          )}

          {role && (
            <button
              type="button"
              className="secondary-button transmission-stop"
              onClick={stopSession}
            >
              <MonitorStop size={18} />
              Sair da transmissão
            </button>
          )}
        </div>

        {role && (
          <section className="room-chat">
            <div className="room-chat-header">
              <div>
                <MessageCircle size={19} />
                <strong>Chat da sala</strong>
              </div>

              <span>{chatMessages.length} mensagens</span>
            </div>

            <div className="room-chat-messages">
              {chatMessages.length === 0 ? (
                <div className="room-chat-empty">
                  <MessageCircle size={25} />
                  <p>Nenhuma mensagem ainda.</p>
                  <span>
                    Envie uma mensagem para começar a conversa.
                  </span>
                </div>
              ) : (
                chatMessages.map((message) => (
                  <article
                    key={message.id}
                    className={`room-chat-message ${
                      message.sender === role
                        ? "own-message"
                        : ""
                    }`}
                  >
                    <div className="room-chat-message-info">
                      <strong>{message.sender_name}</strong>

                      <time>
                        {new Date(
                          message.sent_at
                        ).toLocaleTimeString("pt-BR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </time>
                    </div>

                    <p>{message.content}</p>
                  </article>
                ))
              )}

              <div ref={chatEndRef} />
            </div>

            {chatError && (
              <p className="form-error room-chat-error">
                {chatError}
              </p>
            )}

            <form
              className="room-chat-form"
              onSubmit={sendChatMessage}
            >
              <input
                type="text"
                value={chatInput}
                onChange={(event) =>
                  setChatInput(event.target.value)
                }
                placeholder="Escreva uma mensagem..."
                maxLength={1000}
                aria-label="Mensagem do chat"
              />

              <button
                type="submit"
                disabled={!chatInput.trim()}
                aria-label="Enviar mensagem"
              >
                <Send size={18} />
              </button>
            </form>

            <p className="room-chat-disclaimer">
              As mensagens são temporárias e serão apagadas
              quando o anfitrião encerrar a sala.
            </p>
          </section>
        )}

        <div className="public-room-code">
          Código da sala: {room.room_code}
        </div>
      </div>
    </main>
  );
}

export default function PublicRoomPage() {
  return (
    <Suspense
      fallback={
        <main className="public-room-page">
          <div className="public-room-card">
            <p className="muted">Carregando sala...</p>
          </div>
        </main>
      }
    >
      <PublicRoomContent />
    </Suspense>
  );
}
