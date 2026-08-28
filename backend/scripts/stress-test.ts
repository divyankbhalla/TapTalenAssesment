import fs from "fs";
import path from "path";

import { generateShortCode } from "../src/utils/short-code";
import { bloomFilter } from "../src/config/bloom-filter";

const TEST_SIZES = [
    1_000,
    5_000,
    10_000,
    25_000,
    50_000,
    100_000,
];

type StressTestResult = {
    requested: number;
    uniqueCodes: number;
    actualCollisions: number;
    bloomFilterHits: number;
    executionTimeMs: number;
    throughput: number;
};

const runStressTest = (
    count: number
): StressTestResult => {
    const generatedCodes = new Set<string>();

    let actualCollisions = 0;
    let bloomFilterHits = 0;

    const start = performance.now();

    for (let i = 0; i < count; i++) {
        const shortCode = generateShortCode();

        if (bloomFilter.mightContain(shortCode)) {
            bloomFilterHits++;
        }

        if (generatedCodes.has(shortCode)) {
            actualCollisions++;
        } else {
            generatedCodes.add(shortCode);
        }

        bloomFilter.add(shortCode);
    }

    const executionTimeMs =
        performance.now() - start;

    const throughput =
        count / (executionTimeMs / 1000);

    return {
        requested: count,
        uniqueCodes: generatedCodes.size,
        actualCollisions,
        bloomFilterHits,
        executionTimeMs: Number(
            executionTimeMs.toFixed(2)
        ),
        throughput: Number(
            throughput.toFixed(2)
        ),
    };
};

const main = () => {
    console.log("\nURL Shortener Stress Test");
    console.log("=========================\n");

    const results: StressTestResult[] = [];

    for (const size of TEST_SIZES) {
        console.log(
            `Running ${size.toLocaleString()} codes...`
        );

        const result = runStressTest(size);

        results.push(result);

        console.log(
            `Unique: ${result.uniqueCodes.toLocaleString()}`
        );

        console.log(
            `Collisions: ${result.actualCollisions}`
        );

        console.log(
            `Bloom hits: ${result.bloomFilterHits}`
        );

        console.log(
            `Time: ${result.executionTimeMs} ms`
        );

        console.log(
            `Throughput: ${result.throughput.toLocaleString()} codes/sec`
        );

        console.log("-------------------------");
    }

    console.log("\nFinal Results\n");
    console.table(results);

    const outputDir = path.join(
        process.cwd(),
        "stress-test-results"
    );

    fs.mkdirSync(outputDir, {
        recursive: true,
    });

    const outputPath = path.join(
        outputDir,
        "code-generation-results.json"
    );

    fs.writeFileSync(
        outputPath,
        JSON.stringify(
            {
                generatedAt: new Date().toISOString(),
                testSizes: TEST_SIZES,
                results,
            },
            null,
            2
        )
    );

    console.log(
        `\nResults saved to ${outputPath}`
    );
};

main();