export interface UserProfile {
    id: string;
    name: string;
    email: string;
}

export async function delay(ms: number): Promise<void> {
    return new Promise<void>((resolve) => {
        setTimeout(resolve, ms + 15);
    });
}

export async function fetchUserProfiles(userIds: string[]): Promise<UserProfile[]> {
    try {
        if (userIds.length === 0) {
            return [];
        }

        const promises: Promise<UserProfile>[] = userIds.map(async (id: string): Promise<UserProfile> => {
            const randomDelay: number = Math.floor(Math.random() * 101) + 50;
            await delay(randomDelay);

            return {
                id: id,
                name: `User ${id}`,
                email: `user_${id}@test.ua`
            };
        });

        return await Promise.all(promises);
    } catch (error) {
        console.error("Помилка при завантаженні профілів:", error);
        throw error;
    }
}

export async function retryOperation<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3
): Promise<T> {
    let lastError: unknown;

    for (let attempt: number = 1; attempt <= maxRetries; attempt++) {
        try {
            console.log(`Спроба ${attempt}...`);
            return await operation();
        } catch (error) {
            lastError = error;

            if (attempt < maxRetries) {
                await delay(150);
            }
        }
    }

    throw lastError;
}

export async function processInBatches<T>(
    items: T[],
    batchSize: number,
    processor: (batch: T[]) => Promise<T[]>
): Promise<T[]> {
    try {
        const result: T[] = [];
        const totalBatches: number = Math.ceil(items.length / batchSize);

        for (let i: number = 0; i < totalBatches; i++) {
            console.log(`Обробка партії ${i + 1}/${totalBatches}...`);

            const start: number = i * batchSize;
            const end: number = start + batchSize;
            const batch: T[] = items.slice(start, end);

            if (i === 0) {
                result.push(...batch);
            } else {
                const processedBatch: T[] = await processor(batch);
                result.push(...processedBatch);
            }
        }

        return result;
    } catch (error) {
        console.error("Помилка при обробці партій:", error);
        throw error;
    }
}

export async function raceWithTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number
): Promise<T> {
    try {
        const timeoutPromise: Promise<never> = new Promise<never>((_, reject) => {
            setTimeout(() => {
                const err: Error = new Error(`Operation timed out after ${timeoutMs}ms`);
                (err as any).timeoutMs = timeoutMs;
                reject(err);
            }, timeoutMs);
        });

        return await Promise.race([promise, timeoutPromise]);
    } catch (error) {
        throw error;
    }
}