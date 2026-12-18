import { DUNGEON_GENERATION, FLOOR_EDGE_TYPES, MAP_HEIGHT, MAP_WIDTH, TILE_SIZE, WALL_TYPES, WORLD_SCALE } from '../config/gameConstants';
import { createSeededRandom } from './SeededRandom';

// 65x60 地城生成器：房間先驗證，再用同一水平線或垂直線上的門口連線。
// 最後才由完整 walkable grid 選擇邊緣地板與牆磚。
export function buildDungeon (scene, options = {})
{
    const floor = Math.max(1, options.floor ?? 1);
    const biome = options.biome;
    const seed = Number(options.seed ?? 0) >>> 0;
    const random = createSeededRandom(seed);
    const dimensions = getDungeonDimensions(floor);
    const metadata = scene.cache.json.get('dungeonTilesetData');
    const tiles = metadata?.tiles || [];
    const labelOf = (tile) => tile.class || tile.type || '';
    const byLabel = (label) => tiles.filter((tile) => labelOf(tile) === label).map((tile) => tile.id);
    const centerFloorIds = byLabel(biome?.floorTileClass || 'floor');
    const edgeFloorIds = getEdgeFloorIds(byLabel);
    const floorIds = new Set([...centerFloorIds, ...Object.values(edgeFloorIds).flat()]);
    const outsideId = tiles.find((tile) => labelOf(tile) === 'Outside_the_Dungeon')?.id ?? 78;
    const wallIds = getWallIds(byLabel);
    const layout = createGeneratedLayout(dimensions, random, outsideId, centerFloorIds);
    const { data, rooms, connections } = layout;

    // 房間與通道全部完成後才選邊緣地板，門口不會留下假的房間邊框。
    const isFloor = (x, y) => floorIds.has(data[y]?.[x]);
    applyEdgeFloorTiles(data, isFloor, edgeFloorIds);

    // 牆磚只讀 walkable snapshot，已畫出的牆不會影響後續選圖。
    const walkable = data.map((row) => row.map((id) => floorIds.has(id)));
    const floorAt = (x, y) => walkable[y]?.[x] === true;

    // 上=1、右=2、下=4、左=8；下方有地板的合法橫牆一律使用 ID 1。
    const wallBySide = {
        1: 'bottom',
        2: 'left',
        4: 'top',
        8: 'right',
        3: 'floorNE',
        6: 'floorSE',
        12: 'floorSW',
        9: 'floorNW',
        7: 'left',
        11: 'bottom',
        13: 'right',
        14: 'top',
        15: 'top'
    };

    const wallByDiagonal = {
        1: 'bottomLeft',
        2: 'topLeft',
        4: 'topRight',
        8: 'bottomRight'
    };

    for (let y = 0; y < data.length; y++)
    {
        for (let x = 0; x < data[y].length; x++)
        {
            if (data[y][x] !== outsideId) continue;

            const side =
                (floorAt(x, y - 1) ? 1 : 0) |
                (floorAt(x + 1, y) ? 2 : 0) |
                (floorAt(x, y + 1) ? 4 : 0) |
                (floorAt(x - 1, y) ? 8 : 0);

            const diagonal =
                (floorAt(x + 1, y - 1) ? 1 : 0) |
                (floorAt(x + 1, y + 1) ? 2 : 0) |
                (floorAt(x - 1, y + 1) ? 4 : 0) |
                (floorAt(x - 1, y - 1) ? 8 : 0);

            if (side === 0 && diagonal === 0) continue;
            if (side === 5) throw new Error('非法牆格 side=5：(' + x + ', ' + y + ')，請檢查房間間距');

            const key = side !== 0 ? wallBySide[side] : wallByDiagonal[diagonal];
            const id = side === 4 || side === 6 || side === 12
                ? 1
                : wallIds[key]?.[0];

            // ID 0 是有效圖塊，不能使用 if (!id) 判斷。
            if (id == null)
            {
                throw new Error('無對應牆磚：(' + x + ', ' + y + ') side=' + side + ', diagonal=' + diagonal);
            }

            data[y][x] = id;
        }
    }

    const map = scene.make.tilemap({ data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
    const tileset = map.addTilesetImage('Dungeon_Tileset', 'dungeonTiles', TILE_SIZE, TILE_SIZE, 0, 0);
    const layer = map.createLayer(0, tileset).setScale(WORLD_SCALE);
    layer.setCollision(wallIds.all);

    scene.physics.world.setBounds(0, 0, dimensions.width * TILE_SIZE * WORLD_SCALE, dimensions.height * TILE_SIZE * WORLD_SCALE);
    scene.cameras.main.setBounds(0, 0, dimensions.width * TILE_SIZE * WORLD_SCALE, dimensions.height * TILE_SIZE * WORLD_SCALE);

    const cornerRoomIndexes = [0, 2, 6, 8];
    const spawnRoomIndex = cornerRoomIndexes[Math.floor(random() * cornerRoomIndexes.length)];
    // 出口固定選最接近幾何中心的房間，讓探索由四角向中央收斂。
    const centerX = dimensions.width / 2, centerY = dimensions.height / 2;
    const exitRoomIndex = rooms.reduce((best, room, index) => {
        const distance = Math.hypot(room.anchor.x - centerX, room.anchor.y - centerY);
        return distance < best.distance ? { index, distance } : best;
    }, { index: 0, distance: Infinity }).index;
    return {
        map,
        layer,
        rooms,
        spawnTile: rooms[spawnRoomIndex].anchor,
        exitTile: rooms[exitRoomIndex].anchor,
        spawnRoomIndex,
        exitRoomIndex,
        floorId: centerFloorIds[0] ?? 6,
        outsideId,
        wallIds: wallIds.all,
        mapWidth: dimensions.width,
        mapHeight: dimensions.height,
        seed,
        walkable
        , biome
    };
}

// 連線只描述房間關係與方向；實際門口會從兩間房的邊界交集隨機選出。
const CONNECTION_SPECS = [
    { from: 0, to: 1, axis: 'horizontal', fromSide: 'right', toSide: 'left' },
    { from: 1, to: 2, axis: 'horizontal', fromSide: 'right', toSide: 'left' },
    { from: 0, to: 3, axis: 'vertical', fromSide: 'bottom', toSide: 'top' },
    { from: 3, to: 4, axis: 'horizontal', fromSide: 'right', toSide: 'left' },
    { from: 4, to: 5, axis: 'horizontal', fromSide: 'right', toSide: 'left' },
    { from: 3, to: 6, axis: 'vertical', fromSide: 'bottom', toSide: 'top' },
    { from: 4, to: 7, axis: 'vertical', fromSide: 'bottom', toSide: 'top' },
    { from: 5, to: 8, axis: 'vertical', fromSide: 'bottom', toSide: 'top' },
    { from: 6, to: 9, axis: 'vertical', fromSide: 'bottom', toSide: 'top' },
    { from: 7, to: 8, axis: 'horizontal', fromSide: 'right', toSide: 'left' },
    { from: 7, to: 9, axis: 'vertical', fromSide: 'bottom', toSide: 'top' }
];

function getDungeonDimensions (floor)
{
    return {
        width: Math.min(DUNGEON_GENERATION.maxWidth, MAP_WIDTH + (floor - 1) * DUNGEON_GENERATION.widthPerFloor),
        height: Math.min(DUNGEON_GENERATION.maxHeight, MAP_HEIGHT + (floor - 1) * DUNGEON_GENERATION.heightPerFloor)
    };
}

function createGeneratedLayout (dimensions, random, outsideId, centerFloorIds)
{
    for (let attempt = 0; attempt < 20; attempt++)
    {
        const rooms = createRoomLayout(dimensions, random);
        try
        {
            validateRoomLayout(rooms, dimensions);
            const connections = createRoomConnections(rooms, random);
            const data = Array.from({ length: dimensions.height }, () => Array(dimensions.width).fill(outsideId));
            rooms.forEach((room) => carveRoom(data, room, centerFloorIds, random));
            const corridorFloorId = centerFloorIds[Math.floor(random() * centerFloorIds.length)] ?? 6;
            connections.forEach((connection) => { validateConnection(rooms, connection); carveCorridor(data, connection, corridorFloorId); });
            validateGeneratedGrid(data, new Set(centerFloorIds), outsideId, rooms[0].anchor, rooms);
            return { data, rooms, connections };
        }
        catch (error)
        {
            if (attempt === 19) throw error;
        }
    }
}

function createRoomLayout (dimensions, random)
{
    const baseRooms = [
        rectangleRoom(3, 5, 14, 10),
        lRoom(20, 4, [[0, 0, 14, 8], [0, 8, 8, 8]], 6, 6),
        rectangleRoom(43, 4, 18, 10),
        lRoom(5, 22, [[0, 0, 14, 8], [7, 8, 11, 8]], 10, 4),
        lRoom(28, 22, [[0, 0, 10, 16], [10, 7, 11, 9]], 5, 8),
        // 與中央房保持至少兩格外部空間，只有 y=32 的門口走廊打通。
        rectangleRoom(52, 23, 11, 10),
        lRoom(8, 40, [[0, 0, 16, 7], [8, 7, 8, 4]], 10, 4),
        rectangleRoom(29, 40, 20, 9),
        rectangleRoom(54, 36, 9, 12),
        // 底部保留一間橫跨大半張地圖的長方房；地板最高到 y=57。
        rectangleRoom(4, 53, 57, 5)
    ];
    const scaleX = ((dimensions.width - 2) / (MAP_WIDTH - 2)) * randomRange(random, DUNGEON_GENERATION.layoutScaleMin, DUNGEON_GENERATION.layoutScaleMax);
    const scaleY = ((dimensions.height - 2) / (MAP_HEIGHT - 2)) * randomRange(random, DUNGEON_GENERATION.layoutScaleMin, DUNGEON_GENERATION.layoutScaleMax);
    return baseRooms.map((room) => transformRoom(room, scaleX, scaleY));
}

function transformRoom (room, scaleX, scaleY)
{
    const parts = room.parts.map((part) => ({
        x: Math.max(0, Math.round(part.x * scaleX)),
        y: Math.max(0, Math.round(part.y * scaleY)),
        width: Math.max(2, Math.round(part.width * scaleX)),
        height: Math.max(2, Math.round(part.height * scaleY))
    }));
    const x = 1 + Math.round((room.x - 1) * scaleX);
    const y = 1 + Math.round((room.y - 1) * scaleY);
    const width = Math.max(...parts.map((part) => part.x + part.width));
    const height = Math.max(...parts.map((part) => part.y + part.height));
    return { x, y, width, height, anchor: { x: x + Math.floor(width / 2), y: y + Math.floor(height / 2) }, parts };
}

function randomRange (random, min, max) { return min + random() * (max - min); }

function rectangleRoom (x, y, width, height)
{
    return {
        x,
        y,
        width,
        height,
        anchor: { x: x + Math.floor(width / 2), y: y + Math.floor(height / 2) },
        parts: [{ x: 0, y: 0, width, height }]
    };
}

function lRoom (x, y, parts, anchorX, anchorY)
{
    // 將 [x, y, width, height] 正規化成 carveRoom 使用的物件格式。
    const normalizedParts = parts.map((part) => Array.isArray(part)
        ? { x: part[0], y: part[1], width: part[2], height: part[3] }
        : part);
    const width = Math.max(...normalizedParts.map((part) => part.x + part.width));
    const height = Math.max(...normalizedParts.map((part) => part.y + part.height));

    return {
        x,
        y,
        width,
        height,
        anchor: { x: x + anchorX, y: y + anchorY },
        parts: normalizedParts
    };
}

function carveRoom (data, room, centerFloorIds, random)
{
    for (const part of room.parts)
        for (let y = part.y; y < part.y + part.height; y++)
            for (let x = part.x; x < part.x + part.width; x++)
                data[room.y + y][room.x + x] = centerFloorIds[Math.floor(random() * centerFloorIds.length)] ?? 6;
}

function carveCorridor (data, connection, floorId)
{
    if (connection.axis === 'horizontal')
        fillHorizontal(data, connection.a.y, connection.a.x, connection.b.x, 3, floorId);
    else
        fillVertical(data, connection.a.x, connection.a.y, connection.b.y, 3, floorId);
}

function fillHorizontal (data, y, fromX, toX, width, floorId)
{
    for (let x = Math.min(fromX, toX); x <= Math.max(fromX, toX); x++)
        for (let offset = -Math.floor(width / 2); offset <= Math.floor(width / 2); offset++)
            data[y + offset][x] = floorId;
}

function fillVertical (data, x, fromY, toY, width, floorId)
{
    for (let y = Math.min(fromY, toY); y <= Math.max(fromY, toY); y++)
        for (let offset = -Math.floor(width / 2); offset <= Math.floor(width / 2); offset++)
            data[y][x + offset] = floorId;
}

function createRoomConnections (rooms, random)
{
    return CONNECTION_SPECS.map((spec) => {
        const candidates = findAlignedDoorPairs(rooms[spec.from], rooms[spec.to], spec.fromSide, spec.toSide, spec.axis);
        if (candidates.length === 0) throw new Error('找不到對齊門口：room=' + spec.from + '->' + spec.to);
        return { ...spec, ...candidates[Math.floor(random() * candidates.length)] };
    });
}

function findAlignedDoorPairs (fromRoom, toRoom, fromSide, toSide, axis)
{
    const candidates = [];
    if (axis === 'horizontal')
    {
        const start = Math.max(fromRoom.y, toRoom.y);
        const end = Math.min(fromRoom.y + fromRoom.height - 1, toRoom.y + toRoom.height - 1);
        for (let y = start; y <= end; y++)
        {
            const a = edgeCellAt(fromRoom, fromSide, y, true);
            const b = edgeCellAt(toRoom, toSide, y, true);
            if (a && b) candidates.push({ a, b });
        }
    }
    else
    {
        const start = Math.max(fromRoom.x, toRoom.x);
        const end = Math.min(fromRoom.x + fromRoom.width - 1, toRoom.x + toRoom.width - 1);
        for (let x = start; x <= end; x++)
        {
            const a = edgeCellAt(fromRoom, fromSide, x, false);
            const b = edgeCellAt(toRoom, toSide, x, false);
            if (a && b) candidates.push({ a, b });
        }
    }
    return candidates;
}

function edgeCellAt (room, side, coordinate, horizontal)
{
    if (horizontal)
    {
        const cells = [];
        for (let x = room.x; x < room.x + room.width; x++) if (isRoomCell(room, x, coordinate)) cells.push({ x, y: coordinate });
        if (cells.length === 0) return null;
        return side === 'right' ? cells[cells.length - 1] : cells[0];
    }

    const cells = [];
    for (let y = room.y; y < room.y + room.height; y++) if (isRoomCell(room, coordinate, y)) cells.push({ x: coordinate, y });
    if (cells.length === 0) return null;
    return side === 'bottom' ? cells[cells.length - 1] : cells[0];
}

function validateGeneratedGrid (data, floorIds, outsideId, spawn, rooms)
{
    const isFloor = (x, y) => floorIds.has(data[y]?.[x]);
    const reachable = new Set([spawn.x + ',' + spawn.y]);
    const queue = [spawn];
    while (queue.length > 0)
    {
        const point = queue.shift();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        {
            const x = point.x + dx;
            const y = point.y + dy;
            const key = x + ',' + y;
            if (isFloor(x, y) && !reachable.has(key))
            {
                reachable.add(key);
                queue.push({ x, y });
            }
        }
    }
    if (rooms.some((room) => !reachable.has(room.anchor.x + ',' + room.anchor.y)))
        throw new Error('房間或出口無法由出生點抵達');

    // 非門口的相對貼近會形成 side=5/10，這代表房間間距不足。
    for (let y = 1; y < data.length - 1; y++) for (let x = 1; x < data[y].length - 1; x++)
    {
        if (data[y][x] !== outsideId) continue;
        const side =
            (isFloor(x, y - 1) ? 1 : 0) |
            (isFloor(x + 1, y) ? 2 : 0) |
            (isFloor(x, y + 1) ? 4 : 0) |
            (isFloor(x - 1, y) ? 8 : 0);
        if (side === 5 || side === 10) throw new Error('房間間距產生非法牆格 side=' + side);

        const diagonal =
            (isFloor(x + 1, y - 1) ? 1 : 0) |
            (isFloor(x + 1, y + 1) ? 2 : 0) |
            (isFloor(x - 1, y + 1) ? 4 : 0) |
            (isFloor(x - 1, y - 1) ? 8 : 0);
        if (side === 0 && diagonal !== 0 && (diagonal & (diagonal - 1)) !== 0)
            throw new Error('對角牆格過於接近：diagonal=' + diagonal);
    }
}

function validateRoomLayout (rooms, dimensions)
{
    const occupancy = new Map();

    for (let index = 0; index < rooms.length; index++)
    {
        const room = rooms[index];
        for (const part of room.parts)
        {
            const minX = room.x + part.x;
            const minY = room.y + part.y;
            const maxX = minX + part.width - 1;
            const maxY = minY + part.height - 1;

            if (minX < 1 || minY < 1 || maxX > dimensions.width - 2 || maxY > dimensions.height - 2)
                throw new Error('房間越界：room=' + index);

            for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++)
            {
                const key = x + ',' + y;
                if (occupancy.has(key)) throw new Error('房間重疊：room=' + index + ' at ' + key);
                occupancy.set(key, index);
            }
        }
    }

    // 房間彼此不得四向或斜角相碰；房間內的兩個 L 分區則屬於同一 room。
    for (const [key, index] of occupancy)
    {
        const [x, y] = key.split(',').map(Number);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
        {
            if (dx === 0 && dy === 0) continue;
            const other = occupancy.get((x + dx) + ',' + (y + dy));
            if (other !== undefined && other !== index)
                throw new Error('房間相碰：room=' + index + ', room=' + other + ' at (' + x + ', ' + y + ')');
        }
    }
}

function validateConnection (rooms, connection)
{
    const { from, to, axis, a, b } = connection;
    if (axis === 'horizontal' && a.y !== b.y) throw new Error('水平通道門口 y 不一致');
    if (axis === 'vertical' && a.x !== b.x) throw new Error('垂直通道門口 x 不一致');
    if (axis !== 'horizontal' && axis !== 'vertical') throw new Error('未知通道方向：' + axis);

    if (!isBoundaryDoor(rooms[from], a) || !isBoundaryDoor(rooms[to], b))
        throw new Error('門口不在房間邊界：room=' + from + '->' + to);

    for (let index = 0; index < rooms.length; index++)
    {
        if (index === from || index === to) continue;
        if (lineHitsRoom(connection, rooms[index]))
            throw new Error('通道穿過第三間房：room=' + from + '->' + to);
    }
}

function isBoundaryDoor (room, point)
{
    if (!isRoomCell(room, point.x, point.y)) return false;
    return [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .some(([dx, dy]) => !isRoomCell(room, point.x + dx, point.y + dy));
}

function isRoomCell (room, x, y)
{
    return room.parts.some((part) =>
        x >= room.x + part.x && x < room.x + part.x + part.width &&
        y >= room.y + part.y && y < room.y + part.y + part.height);
}

function lineHitsRoom (connection, room)
{
    const { a, b, axis } = connection;
    if (axis === 'horizontal')
    {
        for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++)
            for (let offset = -1; offset <= 1; offset++)
                if (isRoomCell(room, x, a.y + offset)) return true;
    }
    else
    {
        for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++)
            for (let offset = -1; offset <= 1; offset++)
                if (isRoomCell(room, a.x + offset, y)) return true;
    }
    return false;
}

function getEdgeFloorIds (byLabel)
{
    return {
        topLeft: byLabel(FLOOR_EDGE_TYPES.topLeft),
        top: byLabel(FLOOR_EDGE_TYPES.top),
        topRight: byLabel(FLOOR_EDGE_TYPES.topRight),
        left: byLabel(FLOOR_EDGE_TYPES.left),
        right: byLabel(FLOOR_EDGE_TYPES.right),
        bottomLeft: byLabel(FLOOR_EDGE_TYPES.bottomLeft),
        bottom: byLabel(FLOOR_EDGE_TYPES.bottom),
        bottomRight: byLabel(FLOOR_EDGE_TYPES.bottomRight)
    };
}

function applyEdgeFloorTiles (data, isFloor, edge)
{
    for (let y = 1; y < data.length - 1; y++) for (let x = 1; x < data[y].length - 1; x++)
    {
        if (!isFloor(x, y)) continue;
        const up = isFloor(x, y - 1), right = isFloor(x + 1, y), down = isFloor(x, y + 1), left = isFloor(x - 1, y);
        const missing = [!up, !right, !down, !left].filter(Boolean).length;
        if (missing === 0 || missing > 2) continue;
        if (!up && !left && right && down) data[y][x] = edge.topLeft[0] ?? data[y][x];
        else if (!up && !right && left && down) data[y][x] = edge.topRight[0] ?? data[y][x];
        else if (!down && !left && up && right) data[y][x] = edge.bottomLeft[0] ?? data[y][x];
        else if (!down && !right && up && left) data[y][x] = edge.bottomRight[0] ?? data[y][x];
        else if (!up && right && down && left) data[y][x] = edge.top[0] ?? data[y][x];
        else if (!right && up && down && left) data[y][x] = edge.right[0] ?? data[y][x];
        else if (!down && up && right && left) data[y][x] = edge.bottom[0] ?? data[y][x];
        else if (!left && up && right && down) data[y][x] = edge.left[0] ?? data[y][x];
    }
}

function getWallIds (byLabel)
{
    const ids = {};
    for (const [name, type] of Object.entries(WALL_TYPES)) ids[name] = byLabel(type);
    ids.all = Object.values(ids).flat();
    return ids;
}
