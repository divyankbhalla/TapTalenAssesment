import api from "./api";

export interface Url {
    id: string;
    originalUrl: string;
    shortCode: string;
    expiresAt: string;
    clicks: number;
    createdAt: string;
    updatedAt: string;
    userId: string;
}

export interface CreateUrlPayload {
    originalUrl: string;
    expiresInHours?: number;
}

export interface UpdateUrlPayload {
    originalUrl?: string;
    expiresInHours?: number;
}

export const getUrls = async (): Promise<Url[]> => {
    const response = await api.get("/api/urls");

    return response.data.urls;
};

export const createUrl = async (
    data: CreateUrlPayload
): Promise<Url> => {
    const response = await api.post(
        "/api/urls",
        data
    );

    return response.data.url;
};

export const updateUrl = async (
    id: string,
    data: UpdateUrlPayload
): Promise<Url> => {
    const response = await api.patch(
        `/api/urls/${id}`,
        data
    );

    return response.data.url;
};

export const deleteUrl = async (
    id: string
): Promise<void> => {
    await api.delete(`/api/urls/${id}`);
};