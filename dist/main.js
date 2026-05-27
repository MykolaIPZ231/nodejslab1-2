"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const functions_1 = require("./functions");
async function main() {
    console.log("Паралельне завантаження");
    console.time("fetchUserProfiles");
    const profiles = await (0, functions_1.fetchUserProfiles)(["1", "2", "3", "4", "5"]);
    console.timeEnd("fetchUserProfiles");
    console.log(`Завантажено ${profiles.length} профілів`);
    console.log(profiles);
    console.log("\nRetry");
    let attempt = 0;
    const result = await (0, functions_1.retryOperation)(async () => {
        attempt++;
        if (attempt < 2) {
            throw new Error("Помилка");
        }
        return "Успіх!";
    }, 3);
    console.log(result);
    console.log("\nBatch");
    const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const processed = await (0, functions_1.processInBatches)(items, 3, async (batch) => {
        await (0, functions_1.delay)(50);
        return batch.map((n) => n * 2);
    });
    console.log("Оброблено:", processed);
    console.log("\nTimeout");
    try {
        await (0, functions_1.raceWithTimeout)((0, functions_1.delay)(200), 100);
    }
    catch (err) {
        if (err instanceof Error) {
            console.error("Timeout:", err.message);
            console.error("timeoutMs:", err.timeoutMs);
        }
    }
}
main().catch(console.error);
