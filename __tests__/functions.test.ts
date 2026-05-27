import {
    fetchUserProfiles,
    retryOperation,
    processInBatches,
    raceWithTimeout,
    delay
} from "../src/functions";

describe("fetchUserProfiles", () => {
    it("повертає порожній масив, якщо userIds порожній", async () => {
        const result = await fetchUserProfiles([]);

        expect(result).toEqual([]);
        expect(result).toHaveLength(0);
    });

    it("завантажує профілі користувачів", async () => {
        const result = await fetchUserProfiles(["1", "2"]);

        expect(result).toHaveLength(2);
        expect(result[0]).toEqual({
            id: "1",
            name: "User 1",
            email: "user_1@test.ua"
        });
    });

    it("кожен профіль має властивості id, name та email", async () => {
        const result = await fetchUserProfiles(["5"]);

        expect(result[0]).toHaveProperty("id", "5");
        expect(result[0]).toHaveProperty("name", "User 5");
        expect(result[0]).toHaveProperty("email", "user_5@test.ua");
    });
});

describe("retryOperation", () => {
    let consoleSpy: jest.SpyInstance;

    beforeEach(() => {
        jest.useFakeTimers();
        consoleSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.useRealTimers();
        consoleSpy.mockRestore();
    });

    it("повертає результат, якщо операція успішна з першої спроби", async () => {
        const operation = jest.fn(async (): Promise<string> => "Успіх");

        const result = await retryOperation(operation, 3);

        expect(result).toBe("Успіх");
        expect(operation).toHaveBeenCalledTimes(1);
        expect(consoleSpy).toHaveBeenCalledTimes(1);
    });

    it("повторює операцію після помилки", async () => {
        let attempts = 0;

        const operation = jest.fn(async (): Promise<string> => {
            attempts++;

            if (attempts < 2) {
                throw new Error("Помилка");
            }

            return "Успіх";
        });

        const promise = retryOperation(operation, 3);

        await jest.advanceTimersByTimeAsync(165);

        const result = await promise;

        expect(result).toBe("Успіх");
        expect(operation).toHaveBeenCalledTimes(2);
    });

    it("викидає останню помилку після всіх спроб", async () => {
        const operation = jest.fn(async (): Promise<string> => {
            throw new Error("Кінець");
        });

        const promise = retryOperation(operation, 3);
        const assertion = expect(promise).rejects.toThrow("Кінець");

        await jest.advanceTimersByTimeAsync(330);

        await assertion;

        expect(operation).toHaveBeenCalledTimes(3);
    });

    it("працює з дефолтним maxRetries", async () => {
        const operation = jest.fn(async (): Promise<string> => {
            throw new Error("Default retries");
        });

        const promise = retryOperation(operation);
        const assertion = expect(promise).rejects.toThrow("Default retries");

        await jest.advanceTimersByTimeAsync(330);

        await assertion;

        expect(operation).toHaveBeenCalledTimes(3);
    });
});

describe("processInBatches", () => {
    let consoleSpy: jest.SpyInstance;

    beforeEach(() => {
        consoleSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    });

    afterEach(() => {
        consoleSpy.mockRestore();
    });

    it("обробляє масив партіями", async () => {
        const processor = jest.fn(async (batch: number[]): Promise<number[]> => {
            return batch.map((n: number): number => n * 2);
        });

        const result = await processInBatches([1, 2, 3, 4, 5], 2, processor);

        expect(result).toEqual([1, 2, 6, 8, 10]);
        expect(processor).toHaveBeenCalledTimes(2);
    });

    it("не обробляє першу партію", async () => {
        const processor = jest.fn(async (batch: number[]): Promise<number[]> => {
            return batch.map((n: number): number => n * 10);
        });

        const result = await processInBatches([1, 2, 3, 4], 2, processor);

        expect(result).toEqual([1, 2, 30, 40]);
        expect(processor).toHaveBeenCalledTimes(1);
    });

    it("логує прогрес обробки партій", async () => {
        const processor = jest.fn(async (batch: number[]): Promise<number[]> => batch);

        await processInBatches([1, 2, 3], 1, processor);

        expect(consoleSpy).toHaveBeenCalledTimes(3);
        expect(consoleSpy).toHaveBeenCalledWith("Обробка партії 1/3...");
    });
});

describe("raceWithTimeout", () => {
    describe("raceWithTimeout", () => {
        beforeEach(() => {
            jest.useFakeTimers();
        });

        afterEach(() => {
            jest.useRealTimers();
        });

        it("повертає результат, якщо promise виконався швидше за timeout", async () => {
            const promise = delay(50).then((): string => "Готово");

            const resultPromise = raceWithTimeout(promise, 100);

            await jest.advanceTimersByTimeAsync(70);

            await expect(resultPromise).resolves.toBe("Готово");
        });

        it("викидає помилку, якщо час виконання перевищено", async () => {
            const promise = delay(200).then((): string => "Готово");

            const resultPromise = raceWithTimeout(promise, 100);
            const assertion = expect(resultPromise).rejects.toThrow("Operation timed out after 100ms");

            await jest.advanceTimersByTimeAsync(100);

            await assertion;
        });

        it("додає timeoutMs до обʼєкта помилки", async () => {
            const promise = delay(200).then((): string => "Готово");

            const resultPromise = raceWithTimeout(promise, 100);

            const assertion = resultPromise.catch((err) => {
                expect((err as any).timeoutMs).toBe(100);
                expect(err).toBeInstanceOf(Error);
                expect(err.message).toBe("Operation timed out after 100ms");
            });

            await jest.advanceTimersByTimeAsync(100);

            await assertion;
        });
    });
});