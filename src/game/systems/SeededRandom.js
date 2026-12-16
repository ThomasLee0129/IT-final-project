// 可重現的 32-bit seeded random。多人模式只需同步同一個 runSeed，
// 各端便能以 floor 派生出相同的地圖與怪物配置。
export function createSeededRandom (seed)
{
    let state = (Number(seed) >>> 0) || 0x6d2b79f5;
    return () => {
        state = Math.imul(state ^ (state >>> 15), state | 1);
        state ^= state + Math.imul(state ^ (state >>> 7), state | 61);
        return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
    };
}

export function createRunSeed ()
{
    return ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
}

export function deriveFloorSeed (runSeed, floor)
{
    let hash = (Number(runSeed) >>> 0) ^ Math.imul(Number(floor) >>> 0, 0x45d9f3b);
    hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
    return (hash ^ (hash >>> 16)) >>> 0;
}
