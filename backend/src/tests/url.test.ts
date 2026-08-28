import request from "supertest";
import app from "../app";

const createUserAndLogin = async () => {
    const email = `url-test-${Date.now()}-${Math.random()}@example.com`;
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

describe("URL API", () => {
    it("should create a short URL for an authenticated user", async () => {
        const { token } = await createUserAndLogin();

        const response = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${token}`)
            .send({
                originalUrl: "https://example.com",
                expiresInHours: 6,
            });

        expect(response.status).toBe(201);

        expect(response.body).toHaveProperty("url");
        expect(response.body.url).toHaveProperty("id");
        expect(response.body.url).toHaveProperty("shortCode");

        expect(response.body.url.shortCode).toHaveLength(4);
        expect(response.body.url.originalUrl).toBe(
            "https://example.com"
        );
    });

    it("should reject URL creation without authentication", async () => {
        const response = await request(app)
            .post("/api/urls")
            .send({
                originalUrl: "https://example.com",
                expiresInHours: 6,
            });

        expect(response.status).toBe(401);
    });

    it("should accept the minimum expiry of 1 hour", async () => {
        const { token } = await createUserAndLogin();

        const response = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${token}`)
            .send({
                originalUrl: "https://example.com",
                expiresInHours: 1,
            });

        expect(response.status).toBe(201);
    });

    it("should accept the maximum expiry of 24 hours", async () => {
        const { token } = await createUserAndLogin();

        const response = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${token}`)
            .send({
                originalUrl: "https://example.com",
                expiresInHours: 24,
            });

        expect(response.status).toBe(201);
    });

    it("should reject expiry greater than 24 hours", async () => {
        const { token } = await createUserAndLogin();

        const response = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${token}`)
            .send({
                originalUrl: "https://example.com",
                expiresInHours: 25,
            });

        expect(response.status).toBe(400);
    });

    it("should reject expiry less than 1 hour", async () => {
        const { token } = await createUserAndLogin();

        const response = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${token}`)
            .send({
                originalUrl: "https://example.com",
                expiresInHours: 0,
            });

        expect(response.status).toBe(400);
    });

    it("should get only the authenticated user's URLs", async () => {
        const userA = await createUserAndLogin();
        const userB = await createUserAndLogin();

        await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${userA.token}`)
            .send({
                originalUrl: "https://user-a.com",
                expiresInHours: 6,
            });

        await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${userB.token}`)
            .send({
                originalUrl: "https://user-b.com",
                expiresInHours: 6,
            });

        const responseA = await request(app)
            .get("/api/urls")
            .set("Authorization", `Bearer ${userA.token}`);

        expect(responseA.status).toBe(200);

        expect(
            responseA.body.urls.some(
                (url: any) =>
                    url.originalUrl === "https://user-a.com"
            )
        ).toBe(true);

        expect(
            responseA.body.urls.some(
                (url: any) =>
                    url.originalUrl === "https://user-b.com"
            )
        ).toBe(false);
    });

    it("should reject getting URLs without authentication", async () => {
        const response = await request(app)
            .get("/api/urls");

        expect(response.status).toBe(401);
    });

    it("should update a URL owned by the authenticated user", async () => {
        const { token } = await createUserAndLogin();

        const createResponse = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${token}`)
            .send({
                originalUrl: "https://old-example.com",
                expiresInHours: 6,
            });

        expect(createResponse.status).toBe(201);

        const urlId = createResponse.body.url.id;

        const updateResponse = await request(app)
            .patch(`/api/urls/${urlId}`)
            .set("Authorization", `Bearer ${token}`)
            .send({
                originalUrl: "https://new-example.com",
                expiresInHours: 12,
            });

        expect(updateResponse.status).toBe(200);

        expect(
            updateResponse.body.url.originalUrl
        ).toBe("https://new-example.com");
    });

    it("should reject updating another user's URL", async () => {
        const userA = await createUserAndLogin();
        const userB = await createUserAndLogin();

        const createResponse = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${userA.token}`)
            .send({
                originalUrl: "https://user-a.com",
                expiresInHours: 6,
            });

        expect(createResponse.status).toBe(201);

        const urlId = createResponse.body.url.id;

        const updateResponse = await request(app)
            .patch(`/api/urls/${urlId}`)
            .set("Authorization", `Bearer ${userB.token}`)
            .send({
                originalUrl: "https://hacked-example.com",
            });

        expect(updateResponse.status).toBe(404);
    });

    it("should delete a URL owned by the authenticated user", async () => {
        const { token } = await createUserAndLogin();

        const createResponse = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${token}`)
            .send({
                originalUrl: "https://delete-example.com",
                expiresInHours: 6,
            });

        expect(createResponse.status).toBe(201);

        const urlId = createResponse.body.url.id;

        const deleteResponse = await request(app)
            .delete(`/api/urls/${urlId}`)
            .set("Authorization", `Bearer ${token}`);

        expect(deleteResponse.status).toBe(204);
    });

    it("should reject deleting another user's URL", async () => {
        const userA = await createUserAndLogin();
        const userB = await createUserAndLogin();

        const createResponse = await request(app)
            .post("/api/urls")
            .set("Authorization", `Bearer ${userA.token}`)
            .send({
                originalUrl: "https://user-a-delete.com",
                expiresInHours: 6,
            });

        expect(createResponse.status).toBe(201);

        const urlId = createResponse.body.url.id;

        const deleteResponse = await request(app)
            .delete(`/api/urls/${urlId}`)
            .set("Authorization", `Bearer ${userB.token}`);

        expect(deleteResponse.status).toBe(404);
    });

    it("should reject updating a URL without authentication", async () => {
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

        const response = await request(app)
            .patch(`/api/urls/${urlId}`)
            .send({
                originalUrl: "https://new-example.com",
            });

        expect(response.status).toBe(401);
    });

    it("should reject deleting a URL without authentication", async () => {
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

        const response = await request(app)
            .delete(`/api/urls/${urlId}`);

        expect(response.status).toBe(401);
    });
});