
"use client";

import { useEffect, useState, useRef } from "react";
import { API_URL, hostAccess, sessionsApi } from "@/lib/api";
import { notifyPreferencesChanged } from "@/lib/preferences";

type StreamQuality = "low" | "medium" | "high";

interface Preferences {
  appearance: Appearance;
  reduceAnimations: boolean;
  streamQuality: StreamQuality;
  enableAudio: boolean;
}

const STORAGE_KEY = "cinema_preferences";

const defaultPreferences: Preferences = {
  appearance: "system",
  reduceAnimations: false,
  streamQuality: "medium",
  enableAudio: true,
};

export default function ConfiguracoesPage() {
  const [password, setPassword] = useState("");
  const [hasPassword, setHasPassword] = useState(false);
  const [preferences, setPreferences] =
    useState<Preferences>(defaultPreferences);

  const [backendStatus, setBackendStatus] = useState<
    "idle" | "checking" | "online" | "offline"
  >("idle");

  const [sessionCount, setSessionCount] = useState<number | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isQualityOpen, setIsQualityOpen] = useState(false);
  const qualityDropdownRef = useRef<HTMLDivElement>(null);

  const qualityOptions: { value: StreamQuality; label: string }[] = [
    { value: "low", label: "Baixa - conexão limitada" },
    { value: "medium", label: "Média - equilibrada" },
    { value: "high", label: "Alta - melhor qualidade" },
  ];

  const selectedQuality =
    qualityOptions.find((opt) => opt.value === preferences.streamQuality) ||
    qualityOptions[0];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        qualityDropdownRef.current &&
        !qualityDropdownRef.current.contains(event.target as Node)
      ) {
        setIsQualityOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);



  useEffect(() => {
    setHasPassword(hostAccess.hasPassword());

    const savedPreferences = localStorage.getItem(STORAGE_KEY);

    if (savedPreferences) {
      try {
        const parsed = JSON.parse(savedPreferences);

        setPreferences({
          ...defaultPreferences,
          ...parsed,
        });
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, []);

  function savePassword() {
    setMessage("");
    setError("");

    if (!password.trim()) {
      setError("Informe a senha de anfitrião.");
      return;
    }

    hostAccess.setPassword(password.trim());
    setPassword("");
    setHasPassword(true);

    setMessage(
      "Senha armazenada nesta sessão do navegador. Ela será validada pelo backend nas próximas operações."
    );
  }

  function removePassword() {
    hostAccess.clearPassword();
    setHasPassword(false);
    setSessionCount(null);
    setMessage("Senha removida desta sessão do navegador.");
    setError("");
  }

  function updatePreference<K extends keyof Preferences>(
    key: K,
    value: Preferences[K]
  ) {
    setPreferences((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function savePreferences() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(preferences)
    );

    notifyPreferencesChanged();

    setMessage("Preferências salvas e aplicadas ao sistema.");
    setError("");
  }
  async function checkBackend() {
    setBackendStatus("checking");
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/health`, {
        method: "GET",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("O backend respondeu com erro.");
      }

      setBackendStatus("online");
      setMessage("Conexão com o backend estabelecida.");
    } catch {
      setBackendStatus("offline");
      setError(
        "Não foi possível conectar ao backend. Verifique se o servidor está em execução e se o endereço da API está correto."
      );
    }
  }

  async function loadHistoryInformation() {
    setLoadingHistory(true);
    setError("");
    setMessage("");

    try {
      const sessions = await sessionsApi.list();
      setSessionCount(sessions.length);
      setMessage("Informações do histórico atualizadas.");
    } catch (err) {
      setSessionCount(null);
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível consultar o histórico."
      );
    } finally {
      setLoadingHistory(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 p-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          Configurações
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Gerencie o acesso, as preferências e as informações
          do Cinema entre Amigos.
        </p>
      </div>

      {message && (
        <div
          role="status"
          className="rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-700 dark:text-green-300"
        >
          {message}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <section className="space-y-4 rounded-xl border p-5">
        <div>
          <h2 className="text-lg font-semibold">
            Acesso do anfitrião
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            A senha autoriza operações administrativas e o
            início de transmissões. A validação é realizada
            pelo backend.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              hasPassword
                ? "bg-green-500/10 text-green-700 dark:text-green-300"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {hasPassword
              ? "Senha armazenada nesta sessão"
              : "Senha não configurada neste navegador"}
          </span>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="host-password"
            className="text-sm font-medium"
          >
            Senha de anfitrião
          </label>

          <input
            id="host-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Digite a senha configurada no backend"
            autoComplete="current-password"
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={savePassword}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Salvar senha nesta sessão
          </button>

          <button
            type="button"
            onClick={removePassword}
            className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
          >
            Remover senha
          </button>
        </div>

        <p className="text-xs text-muted-foreground">
          A senha é mantida no sessionStorage e não é incluída
          em URLs. Ao encerrar a sessão do navegador, será
          necessário informá-la novamente.
        </p>
      </section>

      <section className="space-y-4 rounded-xl border p-5">
        <div>
          <h2 className="text-lg font-semibold">
            Preferências da interface
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Preferências locais para a experiência de uso.
          </p>
        </div>

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={preferences.reduceAnimations}
            onChange={(event) =>
              updatePreference(
                "reduceAnimations",
                event.target.checked
              )
            }
            className="h-4 w-4"
          />
          Reduzir animações da interface
        </label>
      </section>

      <section className="space-y-4 rounded-xl border p-5">
  <div>
    <h2 className="text-lg font-semibold">
      Preferências de transmissão
    </h2>
    <p className="mt-1 text-sm text-muted-foreground">
      Configurações desejadas para o compartilhamento
      de tela e áudio.
    </p>
  </div>

  <div className="space-y-2">
    <label
      htmlFor="quality"
      className="text-sm font-medium"
    >
      Qualidade preferida
    </label>

    <div ref={qualityDropdownRef} className="relative w-full">
      <button
        type="button"
        id="quality"
        onClick={() => setIsQualityOpen(!isQualityOpen)}
        className="flex w-full items-center justify-between rounded-lg border bg-background px-3 py-2 text-left text-sm"
      >
        <span>{selectedQuality.label}</span>
        <span className="ml-2 text-xs opacity-70">▼</span>
      </button>

      {isQualityOpen && (
        <ul className="absolute z-50 mt-1 w-full overflow-hidden rounded-lg border border-[#8B70DB] bg-[#BCA7FF] py-1 shadow-lg">
          {qualityOptions.map((option) => (
            <li
              key={option.value}
              onClick={() => {
                updatePreference("streamQuality", option.value);
                setIsQualityOpen(false);
              }}
              className="cursor-pointer px-3 py-2 text-sm text-white transition-colors hover:bg-[#8B70DB]"
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  </div>

  <label className="flex items-center gap-3 text-sm">
    <input
      type="checkbox"
      checked={preferences.enableAudio}
      onChange={(event) =>
        updatePreference(
          "enableAudio",
          event.target.checked
        )
      }
      className="h-4 w-4"
    />
    Preferir compartilhamento de áudio
  </label>

  <p className="text-xs text-muted-foreground">
    Essas opções são armazenadas como preferências.
    A qualidade e o áudio ainda precisam ser conectados
    à lógica WebRTC para produzirem efeito na transmissão.
  </p>
</section>

      <section className="space-y-4 rounded-xl border p-5">
        <div>
          <h2 className="text-lg font-semibold">
            Histórico e armazenamento
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Consulte a quantidade de sessões registradas.
            As mensagens do chat continuam temporárias e não
            fazem parte do histórico persistido.
          </p>
        </div>

        <div className="rounded-lg bg-muted/50 p-4">
          <p className="text-sm text-muted-foreground">
            Sessões registradas
          </p>

          <p className="mt-1 text-2xl font-semibold">
            {sessionCount === null ? "—" : sessionCount}
          </p>
        </div>

        <button
          type="button"
          onClick={loadHistoryInformation}
          disabled={loadingHistory || !hasPassword}
          className="rounded-lg border px-4 py-2 text-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loadingHistory
            ? "Consultando..."
            : "Consultar histórico"}
        </button>

        {!hasPassword && (
          <p className="text-xs text-muted-foreground">
            Informe a senha de anfitrião para consultar o histórico.
          </p>
        )}

        <p className="text-xs text-muted-foreground">
          O tamanho ocupado no banco de dados não é medido
          nesta versão. A quantidade exibida corresponde às
          sessões retornadas pela API.
        </p>
      </section>

      <section className="space-y-4 rounded-xl border p-5">
        <div>
          <h2 className="text-lg font-semibold">
            Diagnóstico de conexão
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Verifique se o frontend consegue alcançar o backend.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              backendStatus === "online"
                ? "bg-green-500/10 text-green-700 dark:text-green-300"
                : backendStatus === "offline"
                  ? "bg-red-500/10 text-red-700 dark:text-red-300"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {backendStatus === "online"
              ? "Backend conectado"
              : backendStatus === "offline"
                ? "Backend indisponível"
                : backendStatus === "checking"
                  ? "Verificando conexão..."
                  : "Não verificado"}
          </span>

          <button
            type="button"
            onClick={checkBackend}
            disabled={backendStatus === "checking"}
            className="rounded-lg border px-4 py-2 text-sm hover:bg-muted disabled:opacity-50"
          >
            Testar conexão
          </button>
        </div>

        <p className="break-all text-xs text-muted-foreground">
          Endereço da API: {API_URL}
        </p>
      </section>

      <section className="space-y-3 rounded-xl border p-5">
        <h2 className="text-lg font-semibold">
          Informações do sistema
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted-foreground">
              Aplicação
            </p>
            <p className="text-sm font-medium">
              Cinema entre Amigos
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">
              Versão
            </p>
            <p className="text-sm font-medium">1.0.0</p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">
              Frontend
            </p>
            <p className="text-sm font-medium">
              Next.js / React / TypeScript
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">
              Backend
            </p>
            <p className="text-sm font-medium">
              Python / FastAPI
            </p>
          </div>
        </div>
      </section>

      <div className="flex justify-end border-t pt-5">
        <button
          type="button"
          onClick={savePreferences}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Salvar preferências
        </button>
      </div>
    </main>
  );
}
