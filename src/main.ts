import {
    delay,
    fetchUserProfiles,
    retryOperation,
    processInBatches,
    raceWithTimeout
} from "./functions";

async function main(): Promise<void> {
    console.log("Паралельне завантаження");
    console.time("fetchUserProfiles");

    const profiles = await fetchUserProfiles(["1", "2", "3", "4", "5"]);

    console.timeEnd("fetchUserProfiles");
    console.log(`Завантажено ${profiles.length} профілів`);
    console.log(profiles);

    console.log("\nRetry");

    let attempt: number = 0;

    const result = await retryOperation(async (): Promise<string> => {
        attempt++;

        if (attempt < 2) {
            throw new Error("Помилка");
        }

        return "Успіх!";
    }, 3);

    console.log(result);

    console.log("\nBatch");

    const items: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

    const processed = await processInBatches(
        items,
        3,
        async (batch: number[]): Promise<number[]> => {
            await delay(50);
            return batch.map((n: number): number => n * 2);
        }
    );

    console.log("Оброблено:", processed);

    console.log("\nTimeout");

    try {
        await raceWithTimeout(delay(200), 100);
    } catch (err) {
        if (err instanceof Error) {
            console.error("Timeout:", err.message);
            console.error("timeoutMs:", (err as any).timeoutMs);
        }
    }
}

main().catch(console.error);