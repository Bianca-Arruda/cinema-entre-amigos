
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

const HOST_PASSWORD_KEY = "cinema_host_password";

export const hostAccess = {
  setPassword(password: string) {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(HOST_PASSWORD_KEY, password);
    }
  },

  getPassword(): string | null {
    if (typeof window === "undefined") {
      return null;
    }

    return sessionStorage.getItem(HOST_PASSWORD_KEY);
  },

  clearPassword() {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(HOST_PASSWORD_KEY);
    }
  },

  hasPassword(): boolean {
    return Boolean(this.getPassword());
  },
};

export interface Friend {
  id: number;
  name: string;
  phone: string;
  created_at: string;
}

export interface FriendData {
  name: string;
  phone: string;
}

export interface PublicRoomParticipant {
  id: number;
  name: string;
}

export interface PublicRoom {
  id: number;
  title: string;
  room_code: string;
  room_type: "instant" | "scheduled";
  status: "waiting" | "scheduled" | "active" | "finished";
  scheduled_at: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
  participants: PublicRoomParticipant[];
}

export interface Room {
  id: number;
  title: string;
  room_code: string;
  room_type: "instant" | "scheduled";
  status: "waiting" | "scheduled" | "active" | "finished";
  scheduled_at: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
  participants: Friend[];
}

export interface RoomData {
  title: string;
  room_type: "instant" | "scheduled";
  scheduled_at: string | null;
  friend_ids: number[];
}

export interface SessionParticipant {
  id: number;
  friend_name: string;
}

export interface CinemaSession {
  id: number;
  room_id: number | null;
  room_title: string;
  room_code: string;
  room_type: "instant" | "scheduled";
  status: "active" | "finished";
  started_at: string;
  finished_at: string | null;
  participants: SessionParticipant[];
}

export interface HistoryClearResponse {
  message: string;
  deleted_count: number;
}

function getRequiredHostPassword(): string {
  let password = hostAccess.getPassword();

  if (!password && typeof window !== "undefined") {
    password = window.prompt(
      "Digite a senha de anfitrião para acessar esta funcionalidade:"
    );

    if (password?.trim()) {
      password = password.trim();
      hostAccess.setPassword(password);
    } else {
      throw new Error("A senha de anfitrião é necessária.");
    }
  }

  if (!password) {
    throw new Error("A senha de anfitrião é necessária.");
  }

  return password;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  requiresHostAccess = true
): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set("Content-Type", "application/json");

  if (requiresHostAccess) {
    const password = getRequiredHostPassword();
    headers.set("X-Host-Password", password);
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    let message = "Não foi possível realizar a operação.";

    try {
      const error = await response.json();
      message = error.detail || message;
    } catch {
    }

    if (response.status === 403 && requiresHostAccess) {
      hostAccess.clearPassword();
      message = "Senha de anfitrião incorreta ou acesso não autorizado.";
    }

    throw new Error(
      typeof message === "string" ? message : "Dados inválidos."
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const friendsApi = {
  list: () =>
    request<Friend[]>("/friends/"),

  create: (data: FriendData) =>
    request<Friend>("/friends/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: number, data: FriendData) =>
    request<Friend>(`/friends/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  delete: (id: number) =>
    request<void>(`/friends/${id}`, {
      method: "DELETE",
    }),
};

export const roomsApi = {
  list: () =>
    request<Room[]>("/rooms/"),

  history: () =>
    request<Room[]>("/rooms/history"),

  getByCode: (code: string) =>
    request<PublicRoom>(
      `/rooms/code/${encodeURIComponent(code)}`,
      {},
      false
    ),

  getById: (id: number) =>
    request<Room>(`/rooms/${id}`),

  create: (data: RoomData) =>
    request<Room>("/rooms/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: number, data: RoomData) =>
    request<Room>(`/rooms/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  start: (id: number) =>
    request<Room>(`/rooms/${id}/start`, {
      method: "POST",
    }),

  finish: (id: number) =>
    request<Room>(`/rooms/${id}/finish`, {
      method: "POST",
    }),

  delete: (id: number) =>
    request<void>(`/rooms/${id}`, {
      method: "DELETE",
    }),

  clearHistory: () =>
    request<HistoryClearResponse>("/rooms/history", {
      method: "DELETE",
    }),
};

export const sessionsApi = {
  list: () =>
    request<CinemaSession[]>("/sessions/"),

  get: (id: number) =>
    request<CinemaSession>(`/sessions/${id}`),

  delete: (id: number) =>
    request<void>(`/sessions/${id}`, {
      method: "DELETE",
    }),

  clear: () =>
    request<void>("/sessions/", {
      method: "DELETE",
    }),
};
