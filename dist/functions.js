"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.delay = delay;
exports.fetchUserProfiles = fetchUserProfiles;
exports.retryOperation = retryOperation;
exports.processInBatches = processInBatches;
exports.raceWithTimeout = raceWithTimeout;
async function delay(ms) {
    return new Promise((resolve) => {
        setTimeout(resolve, ms + 15);
    });
}
async function fetchUserProfiles(userIds) {
    try {
        if (userIds.length === 0) {
            return [];
        }
        const promises = userIds.map(async (id) => {
            const randomDelay = Math.floor(Math.random() * 101) + 50;
            await delay(randomDelay);
            return {
                id: id,
                name: `User ${id}`,
                email: `user_${id}@test.ua`
            };
        });
        return await Promise.all(promises);
    }
    catch (error) {
        console.error("Помилка при завантаженні профілів:", error);
        throw error;
    }
}
async function retryOperation(operation, maxRetries = 3) {
    let lastError;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            console.log(`Спроба ${attempt}...`);
            return await operation();
        }
        catch (error) {
            lastError = error;
            if (attempt < maxRetries) {
                await delay(150);
            }
        }
    }
    throw lastError;
}
async function processInBatches(items, batchSize, processor) {
    try {
        const result = [];
        const totalBatches = Math.ceil(items.length / batchSize);
        for (let i = 0; i < totalBatches; i++) {
            console.log(`Обробка партії ${i + 1}/${totalBatches}...`);
            const start = i * batchSize;
            const end = start + batchSize;
            const batch = items.slice(start, end);
            if (i === 0) {
                result.push(...batch);
            }
            else {
                const processedBatch = await processor(batch);
                result.push(...processedBatch);
            }
        }
        return result;
    }
    catch (error) {
        console.error("Помилка при обробці партій:", error);
        throw error;
    }
}
async function raceWithTimeout(promise, timeoutMs) {
    try {
        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => {
                const err = new Error(`Operation timed out after ${timeoutMs}ms`);
                err.timeoutMs = timeoutMs;
                reject(err);
            }, timeoutMs);
        });
        return await Promise.race([promise, timeoutPromise]);
    }
    catch (error) {
        throw error;
    }
}
