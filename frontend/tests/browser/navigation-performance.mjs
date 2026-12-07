import assert from 'node:assert/strict';

export function summarizeSamples(values) {
    if (!values.length || values.some(value => !Number.isFinite(value) || value < 0)) {
        throw new Error('invalid_performance_samples');
    }
    const sorted = [...values].sort((a, b) => a - b);
    const percentile = p => Math.round(sorted[Math.ceil(p * sorted.length) - 1] * 10) / 10;
    return { min: percentile(1 / sorted.length), p50: percentile(.5), p95: percentile(.95), max: percentile(1) };
}

// Browser gate uses an authenticated synthetic fixture and request interception.
// This is a warm SPA lab observation, not a production or field benchmark.
// No credentials, raw URLs, user IDs, response payloads or browser trace files
// are emitted. Keep the measurement window bounded and never clear app caches.
export async function measureNotificationNavigation(page, iterations) {
    if (!Number.isInteger(iterations) || iterations < 1 || iterations > 100) {
        throw new Error('BDS_PERF_ITERATIONS must be an integer in 1..100');
    }
    const nav = page.getByRole('navigation', { name: 'Account settings', exact: true });
    const account = page.getByRole('heading', { name: 'Account', exact: true });
    const title = page.getByRole('heading', { name: 'Notifications', exact: true });
    const table = page.getByRole('table');
    const rows = [];
    for (let i = 0; i < iterations; i++) {
        await nav.getByRole('link', { name: 'Account', exact: true }).click();
        await account.waitFor();
        const start = await page.evaluate(() => ({ time: performance.now(), origin: performance.timeOrigin }));
        let documents = 0, preferenceReads = 0;
        const request = req => {
            if (req.isNavigationRequest() && req.resourceType() === 'document') documents++;
            if (req.method() === 'GET' && new URL(req.url()).pathname === '/api/v1/me/notification-preferences') preferenceReads++;
        };
        page.on('request', request);
        try {
            await nav.getByRole('link', { name: 'Notifications', exact: true }).click();
            await title.waitFor();
            const content = await page.evaluate(() => performance.now());
            await table.waitFor();
            await table.locator('input[type=checkbox]:enabled').first().waitFor({ state: 'visible' });
            const finish = await page.evaluate(({ time, origin }) => {
                const end = performance.now();
                const sameDocument = performance.timeOrigin === origin;
                const resources = performance.getEntriesByType('resource').filter(entry => {
                    if (entry.startTime < time || entry.responseEnd > end) return false;
                    try { return new URL(entry.name).origin === location.origin; } catch { return false; }
                });
                return {
                    end, sameDocument,
                    resourceCount: resources.length,
                    transferredBytes: resources.reduce((sum, entry) => sum + entry.transferSize, 0),
                };
            }, start);
            assert.equal(finish.sameDocument, true);
            assert.equal(documents, 0);
            rows.push({
                headingMs: content - start.time,
                readyMs: finish.end - start.time,
                preferenceReads, documents,
                resourceCount: finish.resourceCount,
                transferredBytes: finish.transferredBytes,
            });
        } finally {
            page.off('request', request);
        }
    }
    await nav.getByRole('link', { name: 'Account', exact: true }).click();
    await account.waitFor();
    const metrics = Object.fromEntries(Object.keys(rows[0]).map(key => [key, summarizeSamples(rows.map(row => row[key]))]));
    console.log(JSON.stringify({ scenario: 'warm-account-to-notifications', samples: rows.length,
        method: 'Playwright locator observation; HTTP routing enabled', metrics }));
    return metrics;
}
