import fs from "fs";
import path from "path";
import axios from "axios";

const BASE_URL = "http://localhost:5001";

const CONCURRENCY_LEVELS = [
    100,
    500,
    1000,
];

const password = "password123";

type ConcurrencyResult = {
    concurrency: number;
    successful: number;
    failed: number;
    uniqueShortCodes: number;
    duplicateShortCodes: number;
    executionTimeMs: number;
    throughput: number;
};

const runTest = async (
    concurrency: number
): Promise<ConcurrencyResult> => {
    const email = `stress-${Date.now()}-${concurrency}@example.com`;

    console.log(
        `\nRunning ${concurrency} concurrent requests...`
    );

    await axios.post(
        `${BASE_URL}/api/auth/register`,
        {
            email,
            password,
        }
    );

    const loginResponse = await axios.post(
        `${BASE_URL}/api/auth/login`,
        {
            email,
            password,
        }
    );

    const token = loginResponse.data.token;

    const start = performance.now();

    const requests = Array.from(
        { length: concurrency },
        (_, index) =>
            axios.post(
                `${BASE_URL}/api/urls`,
                {
                    originalUrl:
                        `https://example.com/stress-test/${concurrency}/${index}`,
                    expiresInHours: 6,
                },
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`,
                    },
                }
            )
    );

    const results = await Promise.allSettled(
        requests
    );

    const executionTimeMs =
        performance.now() - start;

    const successful = results.filter(
        (result) =>
            result.status === "fulfilled"
    );

    const failed = results.filter(
        (result) =>
            result.status === "rejected"
    );

    const shortCodes = successful
        .map((result) => {
            if (
                result.status !==
                "fulfilled"
            ) {
                return null;
            }

            return result.value.data.url
                .shortCode;
        })
        .filter(Boolean);

    const uniqueShortCodes =
        new Set(shortCodes);

    const duplicateShortCodes =
        shortCodes.length -
        uniqueShortCodes.size;

    const throughput =
        concurrency /
        (executionTimeMs / 1000);

    const result: ConcurrencyResult = {
        concurrency,
        successful: successful.length,
        failed: failed.length,
        uniqueShortCodes:
            uniqueShortCodes.size,
        duplicateShortCodes,
        executionTimeMs: Number(
            executionTimeMs.toFixed(2)
        ),
        throughput: Number(
            throughput.toFixed(2)
        ),
    };

    console.log(
        `Total requests: ${concurrency}`
    );

    console.log(
        `Successful: ${result.successful}`
    );

    console.log(
        `Failed: ${result.failed}`
    );

    console.log(
        `Unique short codes: ${result.uniqueShortCodes}`
    );

    console.log(
        `Duplicate short codes: ${result.duplicateShortCodes}`
    );

    console.log(
        `Execution time: ${result.executionTimeMs} ms`
    );

    console.log(
        `Throughput: ${result.throughput} requests/sec`
    );

    if (
        result.successful !== concurrency ||
        result.duplicateShortCodes > 0
    ) {
        throw new Error(
            `Concurrency test failed at ${concurrency} requests`
        );
    }

    console.log("✅ PASSED");

    return result;
};

const main = async () => {
    console.log(
        "\nURL Shortener Concurrency Stress Test"
    );

    console.log(
        "====================================="
    );

    const results: ConcurrencyResult[] = [];

    for (
        const concurrency
        of CONCURRENCY_LEVELS
    ) {
        const result =
            await runTest(concurrency);

        results.push(result);
    }

    console.log(
        "\n✅ ALL CONCURRENCY TESTS PASSED"
    );

    const outputDir = path.join(
        process.cwd(),
        "stress-test-results"
    );

    fs.mkdirSync(outputDir, {
        recursive: true,
    });

    const outputPath = path.join(
        outputDir,
        "concurrency-results.json"
    );

    fs.writeFileSync(
        outputPath,
        JSON.stringify(
            {
                baseUrl: BASE_URL,
                generatedAt:
                    new Date().toISOString(),
                concurrencyLevels:
                    CONCURRENCY_LEVELS,
                results,
            },
            null,
            2
        )
    );

    console.log(
        `Results saved to ${outputPath}`
    );
};

main().catch((error) => {
    console.error(
        "\n❌ STRESS TEST FAILED"
    );

    if (axios.isAxiosError(error)) {
        console.error(
            error.response?.data ||
                error.message
        );
    } else {
        console.error(error);
    }

    process.exitCode = 1;
});