import request from "supertest";

import app from "./app";

describe("Health API", () => {
    it("should return API health status", async () => {
        const response = await request(app).get("/health");

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            success: true,
            message: "URL Shortener API is running",
        });
    });
});

describe("Authentication API", () => {
    it("should register a new user", async () => {
        const email =
        `test-${Date.now()}@example.com`;

        const response = await request(app)
        .post("/api/auth/register")
        .send({
            email,
            password: "password123",
        });

        expect(response.status).toBe(201);

        expect(response.body).toHaveProperty(
            "user"
        );

        expect(response.body.user).toHaveProperty(
            "id"
        );

        expect(response.body.user.email).toBe(
            email
        );
    });
});

it("should login an existing user", async () => {
    const email =
        `login-${Date.now()}@example.com`;

    const password = "password123";

    await request(app)
        .post("/api/auth/register")
        .send({
        email,
        password,
        });

    const response = await request(app)
        .post("/api/auth/login")
        .send({
        email,
        password,
        });

    expect(response.status).toBe(200);

    expect(response.body).toHaveProperty(
        "token"
    );

    expect(typeof response.body.token).toBe(
        "string"
    );
});

it("should return the authenticated user", async () => {
    const email =
        `me-${Date.now()}@example.com`;

    const password = "password123";

    await request(app)
        .post("/api/auth/register")
        .send({
        email,
        password,
        });

    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
        email,
        password,
        });

    const token = loginResponse.body.token;

    const response = await request(app)
        .get("/api/auth/me")
        .set(
        "Authorization",
        `Bearer ${token}`
        );

    expect(response.status).toBe(200);

    expect(response.body.user.email).toBe(
        email
    );
});

it("should reject /me without JWT", async () => {
    const response = await request(app)
        .get("/api/auth/me");

    expect(response.status).toBe(401);
});

describe("URL API", () => {
    it("should create a shortened URL", async () => {
        const email =
        `url-${Date.now()}@example.com`;

        const password = "password123";

        await request(app)
        .post("/api/auth/register")
        .send({
            email,
            password,
        });

        const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
            email,
            password,
        });

        const token = loginResponse.body.token;

        const response = await request(app)
        .post("/api/urls")
        .set(
            "Authorization",
            `Bearer ${token}`
        )
        .send({
            originalUrl: "https://github.com",
            expiresInHours: 6,
        });

        expect(response.status).toBe(201);

        expect(response.body.url).toHaveProperty(
        "id"
        );

        expect(response.body.url).toHaveProperty(
        "shortCode"
        );

        expect(
            response.body.url.shortCode
        ).toHaveLength(4);

        expect(
        response.body.url.originalUrl
        ).toBe("https://github.com");

        expect(
        response.body.url.clicks
        ).toBe(0);
    });
});

it("should reject URL creation without authentication", async () => {
    const response = await request(app)
        .post("/api/urls")
        .send({
        originalUrl: "https://github.com",
        expiresInHours: 6,
        });

    expect(response.status).toBe(401);
});

it("should return only the authenticated user's URLs", async () => {
    const email =
        `list-${Date.now()}@example.com`;

    const password = "password123";

    await request(app)
        .post("/api/auth/register")
        .send({
            email,
            password,
        });

    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
            email,
            password,
        });

    const token = loginResponse.body.token;

    await request(app)
        .post("/api/urls")
        .set(
        "Authorization",
        `Bearer ${token}`
        )
        .send({
        originalUrl: "https://github.com",
        expiresInHours: 6,
        });

    const response = await request(app)
        .get("/api/urls")
        .set(
        "Authorization",
        `Bearer ${token}`
        );

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.urls)).toBe(true);
    expect(response.body.urls.length).toBeGreaterThanOrEqual(1);
});

it("should prevent one user from modifying another user's URL", async () => {
    const userAEmail =
        `user-a-${Date.now()}@example.com`;

    const userBEmail =
        `user-b-${Date.now()}@example.com`;

    const password = "password123";

    await request(app)
        .post("/api/auth/register")
        .send({
        email: userAEmail,
        password,
        });

    await request(app)
        .post("/api/auth/register")
        .send({
        email: userBEmail,
        password,
        });

    const loginA = await request(app)
        .post("/api/auth/login")
        .send({
        email: userAEmail,
        password,
        });

    const loginB = await request(app)
        .post("/api/auth/login")
        .send({
        email: userBEmail,
        password,
        });

    const tokenA = loginA.body.token;
    const tokenB = loginB.body.token;

    const createResponse = await request(app)
        .post("/api/urls")
        .set(
        "Authorization",
        `Bearer ${tokenA}`
        )
        .send({
        originalUrl: "https://github.com",
        expiresInHours: 6,
        });

    const urlId =
        createResponse.body.url.id;

    const response = await request(app)
        .patch(`/api/urls/${urlId}`)
        .set(
        "Authorization",
        `Bearer ${tokenB}`
        )
        .send({
        originalUrl: "https://google.com",
        });

    expect(response.status).toBe(404);
});

it("should redirect and increment click count", async () => {
    const email =
        `redirect-${Date.now()}@example.com`;

    const password = "password123";

    await request(app)
        .post("/api/auth/register")
        .send({
        email,
        password,
        });

    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
        email,
        password,
        });

    const token = loginResponse.body.token;

    const createResponse = await request(app)
        .post("/api/urls")
        .set(
        "Authorization",
        `Bearer ${token}`
        )
        .send({
        originalUrl: "https://github.com",
        expiresInHours: 6,
        });

    const shortCode =
        createResponse.body.url.shortCode;

    const response = await request(app)
        .get(`/${shortCode}`)
        .redirects(0);

    expect(response.status).toBe(302);

    expect(response.headers.location).toBe(
        "https://github.com"
    );

    expect(
        createResponse.body.url.clicks
    ).toBe(0);

    const urlsResponse = await request(app)
        .get("/api/urls")
        .set(
        "Authorization",
        `Bearer ${token}`
        );

    const updatedUrl =
        urlsResponse.body.urls.find(
        (url: any) =>
            url.shortCode === shortCode
        );

    expect(updatedUrl.clicks).toBe(1);
});