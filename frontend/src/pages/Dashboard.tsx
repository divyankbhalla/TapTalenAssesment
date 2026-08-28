import { useEffect, useState } from "react";

import { useAuth } from "../context/AuthContext";
import {
    createUrl,
    deleteUrl,
    getUrls,
    updateUrl,
    type Url,
} from "../services/url.service";

const Dashboard = () => {
    const { user, logout } = useAuth();

    const [urls, setUrls] = useState<Url[]>([]);
    const [loading, setLoading] = useState(true);
    const [originalUrl, setOriginalUrl] = useState("");
    const [expiresInHours, setExpiresInHours] = useState(6);
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState("");
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editOriginalUrl, setEditOriginalUrl] = useState("");
    const [editExpiresInHours, setEditExpiresInHours] = useState(6);
    const [savingEdit, setSavingEdit] =useState(false);

    const loadUrls = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getUrls();

            setUrls(data);
        } catch (error: any) {
            setError(
                error.response?.data?.message ||
                "Failed to load URLs"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadUrls();
    }, []);

    const handleEditStart = (url: Url) => {
        setEditingId(url.id);
        setEditOriginalUrl(url.originalUrl);

        const remainingHours = Math.max(
            1,
            Math.min(
                24,
                Math.ceil(
                    (new Date(url.expiresAt).getTime() -
                    Date.now()) /
                    (60 * 60 * 1000)
                )
            )
        );

        setEditExpiresInHours(remainingHours);
    };

    const handleEditCancel = () => {
        setEditingId(null);
        setEditOriginalUrl("");
        setEditExpiresInHours(6);
    };

    const handleEditSave = async () => {
        if (!editingId) {
            return;
        }

        try {
            setSavingEdit(true);
            setError("");

            const updatedUrl = await updateUrl(
                editingId,
                {
                    originalUrl: editOriginalUrl,
                    expiresInHours: editExpiresInHours,
                }
            );

            setUrls((current) =>
                current.map((url) =>
                    url.id === editingId
                    ? updatedUrl
                    : url
                )
            );

            handleEditCancel();
        } catch (error: any) {
            setError(
            error.response?.data?.message ||
                "Failed to update URL"
            );
        } finally {
            setSavingEdit(false);
        }
    };

    const handleCreate = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        try {
            setCreating(true);
            setError("");

            const newUrl = await createUrl({
                originalUrl,
                expiresInHours,
            });

            setUrls((current) => [
                newUrl,
                ...current,
            ]);

            setOriginalUrl("");
            setExpiresInHours(6);
        } catch (error: any) {
            setError(
                error.response?.data?.message ||
                "Failed to create URL"
            );
        } finally {
            setCreating(false);
        }
    };

    const handleDelete = async (id: string) => {
        const confirmed = window.confirm("Are you sure you want to delete this URL?");

        if (!confirmed) {
            return;
        }

        try {
            await deleteUrl(id);

            setUrls((current) =>
                current.filter((url) => url.id !== id)
            );
        } catch (error: any) {
            setError(
                error.response?.data?.message ||
                "Failed to delete URL"
            );
        }
    };

    const isExpired = (expiresAt: string) => {
        return new Date(expiresAt) <= new Date();
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <header className="border-b bg-white">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
                    <div>
                        <h1 className="text-xl font-bold">
                        URL Shortener
                        </h1>

                        <p className="text-sm text-gray-500">
                        {user?.email}
                        </p>
                    </div>

                    <button
                        onClick={logout}
                        className="rounded border px-4 py-2 text-sm hover:bg-gray-100"
                    >
                        Logout
                    </button>
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-6 py-8">
                <div className="mb-8">
                    <h2 className="text-2xl font-bold">
                        Dashboard
                    </h2>

                    <p className="text-gray-500">
                        Create and manage your shortened URLs.
                    </p>
                </div>

                {error && (
                    <div className="mb-6 rounded border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                        {error}
                    </div>
                )}

                {/* Create URL */}
                <div className="mb-8 rounded-lg bg-white p-6 shadow">
                    <h3 className="mb-4 text-lg font-semibold">
                        Shorten a URL
                    </h3>

                    <form
                        onSubmit={handleCreate}
                        className="space-y-4"
                    >
                        <div>
                            <label
                                htmlFor="originalUrl"
                                className="mb-1 block text-sm font-medium"
                            >
                                Original URL
                            </label>

                            <input
                                id="originalUrl"
                                type="url"
                                required
                                value={originalUrl}
                                onChange={(event) =>
                                setOriginalUrl(
                                    event.target.value
                                )
                                }
                                placeholder="https://example.com"
                                className="w-full rounded border px-3 py-2"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="expiresInHours"
                                className="mb-1 block text-sm font-medium"
                            >
                                Expiration
                            </label>

                            <select
                                id="expiresInHours"
                                value={expiresInHours}
                                onChange={(event) =>
                                setExpiresInHours(
                                    Number(event.target.value)
                                )
                                }
                                className="rounded border px-3 py-2"
                            >
                                {Array.from(
                                { length: 24 },
                                (_, index) => index + 1
                                ).map((hours) => (
                                    <option
                                        key={hours}
                                        value={hours}
                                    >
                                        {hours}{" "}
                                        {hours === 1
                                        ? "hour"
                                        : "hours"}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <button
                            type="submit"
                            disabled={creating}
                            className="rounded bg-black px-5 py-2 font-medium text-white disabled:opacity-50"
                        >
                            {creating
                                ? "Creating..."
                                : "Shorten URL"}
                        </button>
                    </form>
                </div>

                {/* URL list */}
                <div className="rounded-lg bg-white shadow">
                    <div className="border-b p-6">
                        <h3 className="text-lg font-semibold">
                            My URLs
                        </h3>
                    </div>

                    {loading ? (
                        <div className="p-6 text-gray-500">
                            Loading URLs...
                        </div>
                    ) : urls.length === 0 ? (
                        <div className="p-6 text-gray-500">
                            You haven't created any URLs yet.
                        </div>
                    ) : (
                        <div className="divide-y">
                            {urls.map((url) => {
                                const expired = isExpired(url.expiresAt);
                                const shortUrl = `${import.meta.env.VITE_API_URL}/${url.shortCode}`;

                                return (
                                    <div
                                        key={url.id}
                                        className="p-6"
                                    >
                                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                                            <div className="min-w-0">
                                                <div className="mb-2 flex items-center gap-2">
                                                    <a
                                                        href={expired ? undefined : shortUrl}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className={`font-medium ${
                                                        expired
                                                            ? "text-gray-400"
                                                            : "underline"
                                                        }`}
                                                    >
                                                        {shortUrl}
                                                    </a>

                                                    <span
                                                        className={`rounded-full px-2 py-1 text-xs ${
                                                        expired
                                                            ? "bg-red-100 text-red-600"
                                                            : "bg-green-100 text-green-600"
                                                        }`}
                                                    >
                                                        {expired
                                                        ? "EXPIRED"
                                                        : "ACTIVE"}
                                                    </span>
                                                </div>

                                                <p className="truncate text-sm text-gray-600">
                                                    {url.originalUrl}
                                                </p>

                                                <div className="mt-2 flex gap-4 text-xs text-gray-500">
                                                    <span>
                                                        Clicks: {url.clicks}
                                                    </span>

                                                    <span>
                                                        Expires:{" "}
                                                        {new Date(
                                                        url.expiresAt
                                                        ).toLocaleString()}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() =>
                                                        navigator.clipboard.writeText(
                                                        shortUrl
                                                        )
                                                    }
                                                    className="rounded border px-3 py-2 text-sm hover:bg-gray-100"
                                                >
                                                    Copy
                                                </button>

                                                <button
                                                    onClick={() => handleEditStart(url)}
                                                    className="rounded border px-3 py-2 text-sm hover:bg-gray-100"
                                                >
                                                    Edit
                                                </button>

                                                {editingId === url.id ? (
                                                    <div className="mt-4 rounded border bg-gray-50 p-4">
                                                        <div className="space-y-4">
                                                            <div>
                                                                <label
                                                                    htmlFor={`edit-url-${url.id}`}
                                                                    className="mb-1 block text-sm font-medium"
                                                                >
                                                                    Original URL
                                                                </label>

                                                                <input
                                                                    id={`edit-url-${url.id}`}
                                                                    type="url"
                                                                    required
                                                                    value={editOriginalUrl}
                                                                    onChange={(event) =>
                                                                        setEditOriginalUrl(
                                                                        event.target.value
                                                                        )
                                                                    }
                                                                    className="w-full rounded border px-3 py-2"
                                                                />
                                                            </div>

                                                            <div>
                                                                <label
                                                                    htmlFor={`edit-expiry-${url.id}`}
                                                                    className="mb-1 block text-sm font-medium"
                                                                >
                                                                    Expiration
                                                                </label>

                                                                <select
                                                                    id={`edit-expiry-${url.id}`}
                                                                    value={editExpiresInHours}
                                                                    onChange={(event) =>
                                                                        setEditExpiresInHours(
                                                                        Number(event.target.value)
                                                                        )
                                                                    }
                                                                    className="rounded border px-3 py-2"
                                                                >
                                                                {Array.from(
                                                                    { length: 24 },
                                                                    (_, index) => index + 1
                                                                ).map((hours) => (
                                                                    <option
                                                                    key={hours}
                                                                    value={hours}
                                                                    >
                                                                    {hours}{" "}
                                                                    {hours === 1
                                                                        ? "hour"
                                                                        : "hours"}
                                                                    </option>
                                                                ))}
                                                                </select>
                                                            </div>

                                                            <div className="flex gap-2">
                                                                <button
                                                                    onClick={handleEditSave}
                                                                    disabled={savingEdit}
                                                                    className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
                                                                >
                                                                {savingEdit
                                                                    ? "Saving..."
                                                                    : "Save"}
                                                                </button>

                                                                <button
                                                                    onClick={handleEditCancel}
                                                                    disabled={savingEdit}
                                                                    className="rounded border px-4 py-2 text-sm hover:bg-white"
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : null}

                                                <button
                                                    onClick={() =>
                                                        handleDelete(url.id)
                                                    }
                                                    className="rounded border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default Dashboard;