import * as Phaser from 'phaser';
import { MAP_HEIGHT, MAP_WIDTH, TILE_SIZE, WALL_TYPES, WORLD_SCALE } from '../config/gameConstants';

// 使用真正的 Tiled tileset 圖片與 JSON 建立程序生成地圖。
// Dungeon_Tileset.json 是 tileset，不是完整地圖，所以這裡使用它的
// tile id 與 type/class 資料產生 Tilemap 陣列。
export function buildDungeon (scene)
{
    const metadata = scene.cache.json.get('dungeonTilesetData');
    const floorId = metadata.tiles.find((tile) => tile.type === 'floor')?.id ?? 6;
    // JSON 明確將 78 標記為 Outside_the_Dungeon，地城外部只能使用它。
    const outsideId = metadata.tiles.find((tile) => tile.type === 'Outside_the_Dungeon')?.id ?? 78;
    const ids = getTileIdsByType(metadata.tiles);
    const data = Array.from({ length: MAP_HEIGHT }, () => Array(MAP_WIDTH).fill(outsideId));
    const rooms = [];
    const carve = (x, y, width, height) => { for (let yy = y; yy < y + height; yy++) for (let xx = x; xx < x + width; xx++) data[yy][xx] = floorId; };

    for (let i = 0; i < 8; i++)
    {
        const width = Phaser.Math.Between(7, 13), height = Phaser.Math.Between(5, 9);
        const x = Phaser.Math.Between(2, MAP_WIDTH - width - 2), y = Phaser.Math.Between(2, MAP_HEIGHT - height - 2);
        carve(x, y, width, height); rooms.push({ x: x + Math.floor(width / 2), y: y + Math.floor(height / 2) });
    }

    rooms.sort((a, b) => a.x - b.x);
    for (let index = 1; index < rooms.length; index++)
    {
        const from = rooms[index - 1], to = rooms[index];
        // 通道寬度固定為 3～4 格，避免房間之間只剩單格通道。
        const corridorWidth = Phaser.Math.Between(3, 4);
        const halfWidth = Math.floor(corridorWidth / 2);
        const startX = Math.min(from.x, to.x);
        const endX = Math.max(from.x, to.x);
        const startY = Math.min(from.y, to.y);
        const endY = Math.max(from.y, to.y);

        for (let x = startX; x <= endX; x++)
        {
            for (let offset = -halfWidth; offset <= halfWidth; offset++)
            {
                if (data[from.y + offset]?.[x] !== undefined) data[from.y + offset][x] = floorId;
            }
        }

        for (let y = startY; y <= endY; y++)
        {
            for (let offset = -halfWidth; offset <= halfWidth; offset++)
            {
                if (data[y]?.[to.x + offset] !== undefined) data[y][to.x + offset] = floorId;
            }
        }
    }

    // 只有緊鄰地板的一格邊界會變成牆壁。
    // 更外圍的區域維持 Outside_the_Dungeon，不會整片填滿牆壁。
    const floorAt = (x, y) => data[y]?.[x] === floorId;
    for (let y = 1; y < MAP_HEIGHT - 1; y++) for (let x = 1; x < MAP_WIDTH - 1; x++)
    {
        if (data[y][x] !== outsideId || ![floorAt(x, y - 1), floorAt(x + 1, y), floorAt(x, y + 1), floorAt(x - 1, y)].some(Boolean)) continue;
        data[y][x] = chooseWallTile(ids, floorAt, x, y);
    }

    const map = scene.make.tilemap({ data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
    const tileset = map.addTilesetImage('Dungeon_Tileset', 'dungeonTiles', TILE_SIZE, TILE_SIZE, 0, 0);
    const layer = map.createLayer(0, tileset).setScale(WORLD_SCALE);
    layer.setCollision(ids.allWalls);
    scene.physics.world.setBounds(0, 0, MAP_WIDTH * TILE_SIZE * WORLD_SCALE, MAP_HEIGHT * TILE_SIZE * WORLD_SCALE);
    scene.cameras.main.setBounds(0, 0, MAP_WIDTH * TILE_SIZE * WORLD_SCALE, MAP_HEIGHT * TILE_SIZE * WORLD_SCALE);

    return { map, layer, spawnTile: rooms[0], exitTile: rooms[rooms.length - 1], floorId, outsideId, wallIds: ids.allWalls };
}

function getTileIdsByType (tiles)
{
    const idsFor = (type) => tiles.filter((tile) => tile.type === type).map((tile) => tile.id);
    const ids = {
        top: idsFor(WALL_TYPES.top), bottom: idsFor(WALL_TYPES.bottom), left: idsFor(WALL_TYPES.left), right: idsFor(WALL_TYPES.right),
        topLeft: idsFor(WALL_TYPES.topLeft), topRight: idsFor(WALL_TYPES.topRight), bottomLeft: idsFor(WALL_TYPES.bottomLeft), bottomRight: idsFor(WALL_TYPES.bottomRight)
    };
    ids.allWalls = Object.values(ids).flat();
    return ids;
}

function chooseWallTile (ids, floorAt, x, y)
{
    const up = floorAt(x, y - 1), right = floorAt(x + 1, y), down = floorAt(x, y + 1), left = floorAt(x - 1, y);
    if (down && right) return ids.topLeft[0]; if (down && left) return ids.topRight[0];
    if (up && right) return ids.bottomLeft[0]; if (up && left) return ids.bottomRight[0];
    if (down) return ids.top[0]; if (up) return ids.bottom[0]; if (right) return ids.left[0]; if (left) return ids.right[0];
    return ids.top[0];
}
