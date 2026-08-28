import request from "supertest";
import app from "../app";
import prisma from "../config/prisma";

const createUserAndLogin = async () => {
    const email = `redirect-test-${Date.now()}-${Math.random()}@example.com`;
    const password = "password123";

    const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({
            email,
            password,
        });

    expect(registerResponse.status).toBe(201);

    const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
            email,
            password,
        });

    expect(loginResponse.status).toBe(200);

    return {
        token: loginResponse.body.token,
        email,
    };
};

describe("URL Redirect API", () => {
    it("should redirect to the original URL", async () => {
        const { token } = await createUserAndLogin();

        const createResponse = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${token}`)
            .send({
                originalUrl: "https://example.com",
                expiresInHours: 6,
            });

        expect(createResponse.status).toBe(201);

        const shortCode =
            createResponse.body.url.shortCode;

        const redirectResponse = await request(app)
            .get(`/${shortCode}`)
            .redirects(0);

        expect(redirectResponse.status).toBe(302);
        expect(redirectResponse.headers.location).toBe(
            "https://example.com"
        );
    });

    it("should increment the click count when the URL is visited", async () => {
        const { token } = await createUserAndLogin();

        const createResponse = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${token}`)
            .send({
                originalUrl: "https://example.com",
                expiresInHours: 6,
            });

        expect(createResponse.status).toBe(201);

        const urlId = createResponse.body.url.id;
        const shortCode =
            createResponse.body.url.shortCode;

        expect(createResponse.body.url.clicks).toBe(0);

        const redirectResponse = await request(app)
            .get(`/${shortCode}`)
            .redirects(0);

        expect(redirectResponse.status).toBe(302);

        const updatedUrl = await prisma.url.findUnique({
            where: {
                id: urlId,
            },
        });

        expect(updatedUrl).not.toBeNull();
        expect(updatedUrl?.clicks).toBe(1);
    });

    it("should increment clicks for every successful redirect", async () => {
        const { token } = await createUserAndLogin();

        const createResponse = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${token}`)
            .send({
                originalUrl: "https://example.com",
                expiresInHours: 6,
            });

        expect(createResponse.status).toBe(201);

        const urlId = createResponse.body.url.id;
        const shortCode =
            createResponse.body.url.shortCode;

        await request(app)
            .get(`/${shortCode}`)
            .redirects(0);

        await request(app)
            .get(`/${shortCode}`)
            .redirects(0);

        await request(app)
            .get(`/${shortCode}`)
            .redirects(0);

        const updatedUrl = await prisma.url.findUnique({
            where: {
                id: urlId,
            },
        });

        expect(updatedUrl?.clicks).toBe(3);
    });

    it("should return 404 for an invalid short code", async () => {
        const response = await request(app)
            .get("/doesnotexist")
            .redirects(0);

        expect(response.status).toBe(404);
    });

    it("should return 410 for an expired URL", async () => {
        const { token } = await createUserAndLogin();

        const createResponse = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${token}`)
            .send({
                originalUrl: "https://example.com",
                expiresInHours: 1,
            });

        expect(createResponse.status).toBe(201);

        const urlId = createResponse.body.url.id;
        const shortCode =
            createResponse.body.url.shortCode;

        // Manually expire the URL in the test database.
        await prisma.url.update({
            where: {
                id: urlId,
            },
            data: {
                expiresAt: new Date(Date.now() - 1000),
            },
        });

        const response = await request(app)
            .get(`/${shortCode}`)
            .redirects(0);

        expect(response.status).toBe(410);
    });

    it("should not increment clicks for an expired URL", async () => {
        const { token } = await createUserAndLogin();

        const createResponse = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${token}`)
            .send({
                originalUrl: "https://example.com",
                expiresInHours: 1,
            });

        expect(createResponse.status).toBe(201);

        const urlId = createResponse.body.url.id;
        const shortCode =
            createResponse.body.url.shortCode;

        await prisma.url.update({
            where: {
                id: urlId,
            },
            data: {
                expiresAt: new Date(Date.now() - 1000),
            },
        });

        const response = await request(app)
            .get(`/${shortCode}`)
            .redirects(0);

        expect(response.status).toBe(410);

        const updatedUrl = await prisma.url.findUnique({
            where: {
                id: urlId,
            },
        });

        expect(updatedUrl?.clicks).toBe(0);
    });
});