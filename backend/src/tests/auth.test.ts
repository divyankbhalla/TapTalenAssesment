import request from "supertest";
import app from "../app";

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

        expect(response.body).toHaveProperty("user");
        expect(response.body.user).toHaveProperty("id");
        expect(response.body.user.email).toBe(email);
    });

    it("should reject duplicate registration", async () => {
        const email =
            `duplicate-${Date.now()}@example.com`;

        const user = {
            email,
            password: "password123",
        };

        const firstResponse = await request(app)
            .post("/api/auth/register")
            .send(user);

        expect(firstResponse.status).toBe(201);

        const secondResponse = await request(app)
            .post("/api/auth/register")
            .send(user);

        expect([400, 409]).toContain(
            secondResponse.status
        );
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

        expect(
            typeof response.body.token
        ).toBe("string");
    });

    it("should reject login with incorrect password", async () => {
        const email =
            `wrong-password-${Date.now()}@example.com`;

        await request(app)
            .post("/api/auth/register")
            .send({
                email,
                password: "password123",
            });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email,
                password: "wrong-password",
            });

        expect(response.status).toBe(401);
    });

    it("should return the authenticated user with a valid JWT", async () => {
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

        expect(
            response.body.user.email
        ).toBe(email);
    });

    it("should reject /me without a JWT", async () => {
        const response = await request(app)
            .get("/api/auth/me");

        expect(response.status).toBe(401);
    });

    it("should reject /me with an invalid JWT", async () => {
        const response = await request(app)
            .get("/api/auth/me")
            .set(
                "Authorization",
                "Bearer invalid-token"
            );

        expect(response.status).toBe(401);
    });
});