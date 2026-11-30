-- ServerScriptService/TikTokLiveStageServer.server.lua
-- Construye la escena vertical 9:16, gestiona los 24 slots R15, el GiantHost y hace polling al bridge local.

local HttpService = game:GetService("HttpService")
local Players = game:GetService("Players")
local Lighting = game:GetService("Lighting")
local Workspace = game:GetService("Workspace")

-- ================= CONFIGURACIOON =================
local CONFIG = {
	BRIDGE_URL = "http://127.0.0.1:8787/roblox/queue",
	POLL_INTERVAL = 1.0,
	TTL_SECONDS = 600, -- 10 minutos
	MAX_DANCERS = 24,
	COLS = 3,
	ROWS = 8,
	COL_SPACING = 3.6,
	ROW_SPACING = 4.6,
	FRONT_ROW_Z = 0, -- Fila 1 más cercana a la cámara
	HOST_USER_ID = 9205136275, -- DanielCB096
	HOST_SCALE = 3.4,
	HOST_Z = 40,
	CAM_POS = Vector3.new(0, 13, -16.5),
	CAM_LOOK = Vector3.new(0, 1.8, 14),
	NEON_PINK = Color3.fromRGB(255, 42, 165),
	NEON_CYAN = Color3.fromRGB(0, 240, 255),
	FLOOR_DARK = Color3.fromRGB(14, 12, 26),
}

-- Ajustes globales de seguridad para escena estática
Players.CharacterAutoLoads = false

-- ================= CONSTRUCCIOON DE ESCENA =================
local StageFolder = Workspace:FindFirstChild("TikTokStage")
if StageFolder then
	StageFolder:Destroy()
end
StageFolder = Instance.new("Folder")
StageFolder.Name = "TikTokStage"
StageFolder.Parent = Workspace

local DancersFolder = Instance.new("Folder")
DancersFolder.Name = "Dancers"
DancersFolder.Parent = StageFolder

-- Quitar Baseplate/SpawnLocation del lugar nuevo: tapaban la pista.
for _, p in ipairs(Workspace:GetChildren()) do
	if p:IsA("BasePart") and (p.Name == "Baseplate" or p:IsA("SpawnLocation")) then
		p:Destroy()
	end
end

local function setupEnvironment()
	-- Limpiar atmósfera previa
	for _, child in ipairs(Lighting:GetChildren()) do
		if child:IsA("Sky") or child:IsA("Atmosphere") or child:IsA("BloomEffect") or child:IsA("ColorCorrectionEffect") then
			child:Destroy()
		end
	end

	Lighting.ClockTime = 13.5
	Lighting.Brightness = 2.4
	Lighting.Ambient = Color3.fromRGB(130, 145, 175)
	Lighting.OutdoorAmbient = Color3.fromRGB(150, 175, 210)
	Lighting.GlobalShadows = true
	Lighting.EnvironmentDiffuseScale = 0.7
	Lighting.EnvironmentSpecularScale = 0.6

	-- Cielo azul de día con nubes procedurales
	local sky = Instance.new("Sky")
	sky.Name = "DaySky"
	sky.CelestialBodiesShown = true
	sky.StarCount = 0
	sky.SunAngularSize = 14
	sky.Parent = Lighting

	local clouds = Workspace.Terrain:FindFirstChildOfClass("Clouds") or Instance.new("Clouds")
	clouds.Cover = 0.58
	clouds.Density = 0.65
	clouds.Color = Color3.fromRGB(255, 255, 255)
	clouds.Parent = Workspace.Terrain

	local bloom = Instance.new("BloomEffect")
	bloom.Intensity = 0.45
	bloom.Size = 18
	bloom.Threshold = 1.15
	bloom.Parent = Lighting

	-- Suelo base oscuro
	local floor = Instance.new("Part")
	floor.Name = "StageFloor"
	floor.Size = Vector3.new(180, 2, 220)
	floor.Position = Vector3.new(0, -1, 45)
	floor.Anchored = true
	floor.CanCollide = true
	floor.Material = Enum.Material.SmoothPlastic
	floor.Color = CONFIG.FLOOR_DARK
	floor.Parent = StageFolder

	-- Cuadrícula neón rosa / cian
	local gridFolder = Instance.new("Folder")
	gridFolder.Name = "NeonGrid"
	gridFolder.Parent = StageFolder

	local gridSpacing = 4
	local minX, maxX = -64, 64
	local minZ, maxZ = -24, 112

	local idx = 0
	for x = minX, maxX, gridSpacing do
		idx += 1
		local line = Instance.new("Part")
		line.Name = "GridX_" .. idx
		line.Size = Vector3.new(0.14, 0.06, maxZ - minZ)
		line.Position = Vector3.new(x, 0.03, (minZ + maxZ) * 0.5)
		line.Anchored = true
		line.CanCollide = false
		line.CastShadow = false
		line.Material = Enum.Material.Neon
		line.Color = (idx % 2 == 0) and CONFIG.NEON_CYAN or CONFIG.NEON_PINK
		line.Parent = gridFolder
	end

	idx = 0
	for z = minZ, maxZ, gridSpacing do
		idx += 1
		local line = Instance.new("Part")
		line.Name = "GridZ_" .. idx
		line.Size = Vector3.new(maxX - minX, 0.06, 0.14)
		line.Position = Vector3.new(0, 0.03, z)
		line.Anchored = true
		line.CanCollide = false
		line.CastShadow = false
		line.Material = Enum.Material.Neon
		line.Color = (idx % 2 == 0) and CONFIG.NEON_PINK or CONFIG.NEON_CYAN
		line.Parent = gridFolder
	end

	-- Ancla de cámara para el cliente
	local camAnchor = Instance.new("Part")
	camAnchor.Name = "CameraAnchor"
	camAnchor.Size = Vector3.new(1, 1, 1)
	camAnchor.CFrame = CFrame.lookAt(CONFIG.CAM_POS, CONFIG.CAM_LOOK)
	camAnchor.Anchored = true
	camAnchor.CanCollide = false
	camAnchor.Transparency = 1
	camAnchor.Parent = StageFolder
end

-- ================= UTILIDADES DE AVATAR R15 =================
local function buildFallbackR15(seedNumber)
	-- Construye un rig R15 procedural limpio sin dependencias externas
	local desc = Instance.new("HumanoidDescription")
	local palettes = {
		{ Color3.fromRGB(255, 70, 175), Color3.fromRGB(30, 30, 45) },
		{ Color3.fromRGB(0, 225, 255), Color3.fromRGB(25, 35, 55) },
		{ Color3.fromRGB(255, 200, 45), Color3.fromRGB(35, 25, 50) },
		{ Color3.fromRGB(140, 95, 255), Color3.fromRGB(20, 25, 40) },
	}
	local pick = palettes[(math.abs(seedNumber or 1) % #palettes) + 1]
	local skinTone = Color3.fromRGB(235, 195, 165)

	desc.HeadColor = skinTone
	desc.LeftArmColor = skinTone
	desc.RightArmColor = skinTone
	desc.TorsoColor = pick[1]
	desc.LeftLegColor = pick[2]
	desc.RightLegColor = pick[2]

	local ok, model = pcall(function()
		return Players:CreateHumanoidModelFromDescription(desc, Enum.HumanoidRigType.R15)
	end)
	desc:Destroy()

	if ok and model then
		return model
	end
	return nil
end

local function reportAvatar(msg)
	pcall(function()
		HttpService:PostAsync(
			"http://127.0.0.1:8787/studio/report",
			HttpService:JSONEncode({ kind = "avatar", message = tostring(msg) }),
			Enum.HttpContentType.ApplicationJson
		)
	end)
end

local function tryAvatarByUserId(uid)
	-- 1) Modelo completo desde UserId
	local ok, res = pcall(function()
		return Players:CreateHumanoidModelFromUserId(uid)
	end)
	if ok and res then
		return res
	end
	local err1 = tostring(res)

	-- 2) HumanoidDescription + rig R15
	local ok2, res2 = pcall(function()
		local desc = Players:GetHumanoidDescriptionFromUserId(uid)
		return Players:CreateHumanoidModelFromDescription(desc, Enum.HumanoidRigType.R15)
	end)
	if ok2 and res2 then
		return res2
	end

	reportAvatar(string.format("uid=%d | 1) %s | 2) %s", uid, err1, tostring(res2)))
	return nil
end

local function createR15Avatar(robloxUserId, fallbackSeed)
	local model = nil
	local uid = tonumber(robloxUserId)

	if uid and uid > 0 then
		model = tryAvatarByUserId(uid)
	end

	if not model then
		model = buildFallbackR15(fallbackSeed)
		if uid and uid > 0 then
			reportAvatar(string.format("uid=%d usa respaldo procedural", uid))
		end
	end

	if not model then
		return nil
	end

	-- Limpiar scripts internos o animadores por defecto que interfieran con Motor6D.Transform
	for _, desc in ipairs(model:GetDescendants()) do
		if desc:IsA("Script") or desc:IsA("LocalScript") or desc:IsA("Animator") then
			desc:Destroy()
		elseif desc:IsA("BasePart") then
			desc.CanCollide = false
			desc.Massless = true
		end
	end

	local hum = model:FindFirstChildOfClass("Humanoid")
	if hum then
		hum.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
		hum.HealthDisplayType = Enum.HumanoidHealthDisplayType.AlwaysOff
		hum.EvaluateStateMachine = false
	end

	local hrp = model:FindFirstChild("HumanoidRootPart")
	if hrp then
		hrp.Anchored = true
		hrp.CanCollide = false
	end

	local head = model:FindFirstChild("Head")
	if head and not head:FindFirstChildOfClass("Decal") then
		local face = Instance.new("Decal")
		face.Name = "face"
		face.Texture = "rbxasset://textures/face.png"
		face.Face = Enum.NormalId.Front
		face.Parent = head
	end

	return model
end

local function placeAvatarOnFloor(model, targetX, targetZ, scaleFactor)
	local hum = model:FindFirstChildOfClass("Humanoid")
	if hum and scaleFactor and scaleFactor ~= 1 then
		local scaleNames = { "BodyDepthScale", "BodyHeightScale", "BodyWidthScale", "HeadScale" }
		for _, sName in ipairs(scaleNames) do
			local val = hum:FindFirstChild(sName)
			if not val then
				val = Instance.new("NumberValue")
				val.Name = sName
				val.Parent = hum
			end
			val.Value = scaleFactor
		end
	end

	local hrp = model:FindFirstChild("HumanoidRootPart")
	if not hrp then
		return
	end

	-- Mirando hacia -Z (donde está la cámara frontal)
	local lookTarget = Vector3.new(targetX, 0, targetZ - 10)
	model:PivotTo(CFrame.lookAt(Vector3.new(targetX, 3 * (scaleFactor or 1), targetZ), lookTarget))

	-- Calcular altura exacta desde la suela hasta HumanoidRootPart
	local minY = math.huge
	for _, part in ipairs(model:GetDescendants()) do
		if part:IsA("BasePart") and part.Name ~= "HumanoidRootPart" then
			local bottom = part.Position.Y - (part.Size.Y * 0.5)
			if bottom < minY then
				minY = bottom
			end
		end
	end

	if minY < math.huge then
		local offset = -minY
		model:PivotTo(model:GetPivot() + Vector3.new(0, offset, 0))
	end
end

local function attachNameTag(model, displayName, isGiant, rowIndex)
	local adornee = model:FindFirstChild("HumanoidRootPart") or model:FindFirstChild("Head")
	if not adornee then
		return
	end

	local existing = adornee:FindFirstChild("TikTokNameTag")
	if existing then
		existing:Destroy()
	end

	-- Tamaño en studs: las etiquetas lejanas se encogen con la perspectiva.
	local bb = Instance.new("BillboardGui")
	bb.Name = "TikTokNameTag"
	bb.Adornee = adornee
	bb.Size = isGiant and UDim2.new(7.0, 0, 1.4, 0) or UDim2.new(3.0, 0, 0.72, 0)
	local rowJitter = (not isGiant and rowIndex and rowIndex % 2 == 0) and 0.3 or 0
	bb.StudsOffset = isGiant and Vector3.new(0, 8.5, 0) or Vector3.new(0, 2.4 + rowJitter, 0)
	bb.AlwaysOnTop = false
	bb.LightInfluence = 0
	bb.MaxDistance = 110
	bb.Parent = adornee

	local bg = Instance.new("Frame")
	bg.Size = UDim2.fromScale(1, 1)
	bg.BackgroundColor3 = Color3.fromRGB(15, 15, 28)
	bg.BackgroundTransparency = 0.05
	bg.BorderSizePixel = 0
	bg.Parent = bb

	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0.45, 0)
	corner.Parent = bg

	local stroke = Instance.new("UIStroke")
	stroke.Thickness = isGiant and 2.5 or 1.6
	stroke.Color = isGiant and CONFIG.NEON_PINK or CONFIG.NEON_CYAN
	stroke.Parent = bg

	local label = Instance.new("TextLabel")
	label.Size = UDim2.new(1, -12, 1, -4)
	label.Position = UDim2.fromOffset(6, 2)
	label.BackgroundTransparency = 1
	label.Font = Enum.Font.GothamBold
	label.TextScaled = true
	label.TextColor3 = Color3.fromRGB(255, 255, 255)
	label.Text = tostring(displayName or "@invitado")
	label.Parent = bg
end

-- ================= GESTIOON DE 24 SLOTS =================
local slots = {} -- [1..24] = { index, pos, model, userKey, createdAt }
local userToSlot = {} -- [userKey] = slotIndex

local function initSlots()
	local idx = 0
	local totalWidth = (CONFIG.COLS - 1) * CONFIG.COL_SPACING
	local startX = -totalWidth * 0.5

	for row = 0, CONFIG.ROWS - 1 do
		-- Ligeramente escalonado en X en filas pares para que se vean los de atrás en cámara 9:16
		local stagger = (row % 2 == 1) and (CONFIG.COL_SPACING * 0.22) or (-CONFIG.COL_SPACING * 0.22)
		local z = CONFIG.FRONT_ROW_Z + (row * CONFIG.ROW_SPACING)

		for col = 0, CONFIG.COLS - 1 do
			idx += 1
			local x = startX + (col * CONFIG.COL_SPACING) + stagger
			slots[idx] = {
				index = idx,
				x = x,
				z = z,
				model = nil,
				userKey = nil,
				createdAt = 0,
			}
		end
	end
end

local function clearSlot(slotIndex)
	local slot = slots[slotIndex]
	if not slot then
		return
	end
	if slot.userKey then
		userToSlot[slot.userKey] = nil
	end
	if slot.model then
		slot.model:Destroy()
	end
	slot.model = nil
	slot.userKey = nil
	slot.createdAt = 0
end

local function findTargetSlot(userKey)
	-- 1. Si el usuario ya está bailando, reutilizar su slot y renovar TTL
	if userKey and userToSlot[userKey] then
		return userToSlot[userKey]
	end

	-- 2. Buscar el primer slot vacío (de adelante hacia atrás)
	for i = 1, CONFIG.MAX_DANCERS do
		if not slots[i].model then
			return i
		end
	end

	-- 3. Reciclar el más antiguo
	local oldestIdx = 1
	local oldestTime = math.huge
	for i = 1, CONFIG.MAX_DANCERS do
		if slots[i].createdAt < oldestTime then
			oldestTime = slots[i].createdAt
			oldestIdx = i
		end
	end
	clearSlot(oldestIdx)
	return oldestIdx
end

local function spawnOrRefreshDancer(ev)
	local user = ev.user or {}
	local userKey = tostring(user.id or user.handle or user.nick or ev.id)
	local displayLabel = (user.nick and user.nick ~= "" and user.nick)
		or (user.handle and user.handle ~= "" and ("@" .. user.handle))
		or "Bailarín"

	local slotIdx = findTargetSlot(userKey)
	local slot = slots[slotIdx]
	local now = os.clock()
	local row = math.ceil(slotIdx / CONFIG.COLS)

	-- Si ya existe el modelo de este mismo usuario, solo actualizar nombre y TTL
	if slot.model and slot.userKey == userKey then
		slot.createdAt = now
		local incomingRbx = tostring(ev.robloxUserId or "")
		if incomingRbx ~= "" and tostring(slot.robloxUserId or "") ~= incomingRbx then
			-- Llegó el avatar real de Roblox: reconstruir el modelo en el mismo puesto.
			clearSlot(slotIdx)
		else
			if row <= 3 then
				attachNameTag(slot.model, displayLabel, false, row)
			end
			return
		end
	end

	clearSlot(slotIdx)

	local model = createR15Avatar(ev.robloxUserId, slotIdx + (tonumber(ev.id) or 0))
	if not model then
		return
	end

	model.Name = string.format("Dancer_%02d", slotIdx)
	model:SetAttribute("SlotIndex", slotIdx)
	model:SetAttribute("PhaseOffset", (slotIdx - 1) * 0.14)
	model:SetAttribute("Tier", tostring(ev.tier or "viewer"))
	model.Parent = DancersFolder

	placeAvatarOnFloor(model, slot.x, slot.z, 1.0)
	if row <= 3 then
		attachNameTag(model, displayLabel, false, row)
	end

	slot.model = model
	slot.userKey = userKey
	slot.robloxUserId = tostring(ev.robloxUserId or "")
	slot.createdAt = now
	userToSlot[userKey] = slotIdx
end

local function spawnGiantHost()
	local existing = StageFolder:FindFirstChild("GiantHost")
	if existing then
		existing:Destroy()
	end

	-- Tarima elevada detrás de la multitud para el host.
	local platform = StageFolder:FindFirstChild("HostStage")
	if not platform then
		platform = Instance.new("Part")
		platform.Name = "HostStage"
		platform.Size = Vector3.new(20, 3, 12)
		platform.Position = Vector3.new(0, 1.5, CONFIG.HOST_Z)
		platform.Anchored = true
		platform.CanCollide = false
		platform.Material = Enum.Material.SmoothPlastic
		platform.Color = Color3.fromRGB(18, 16, 34)
		platform.Parent = StageFolder

		local glow = Instance.new("Part")
		glow.Name = "HostStageGlow"
		glow.Size = Vector3.new(20.4, 0.15, 0.5)
		glow.Position = Vector3.new(0, 3.05, CONFIG.HOST_Z - 5.9)
		glow.Anchored = true
		glow.CanCollide = false
		glow.Material = Enum.Material.Neon
		glow.Color = CONFIG.NEON_CYAN
		glow.Parent = StageFolder
	end

	local hostModel = createR15Avatar(CONFIG.HOST_USER_ID, 999)
	if not hostModel then
		return
	end

	hostModel.Name = "GiantHost"
	hostModel:SetAttribute("PhaseOffset", 0)
	hostModel.Parent = StageFolder

	placeAvatarOnFloor(hostModel, 0, CONFIG.HOST_Z, CONFIG.HOST_SCALE)
	hostModel:PivotTo(hostModel:GetPivot() + Vector3.new(0, 3, 0))
	attachNameTag(hostModel, "DanielCB096", true)
end

-- ================= INICIALIZACIOON Y LOOP DE POLLING =================
setupEnvironment()
initSlots()
spawnGiantHost()

-- Bucle de limpieza por TTL (10 minutos)
task.spawn(function()
	while true do
		task.wait(5)
		local now = os.clock()
		for i = 1, CONFIG.MAX_DANCERS do
			local slot = slots[i]
			if slot.model and (now - slot.createdAt) >= CONFIG.TTL_SECONDS then
				clearSlot(i)
			end
		end
	end
end)

-- Los eventos se procesan de uno en uno: cargar un avatar tarda y dos eventos
-- del mismo usuario no deben competir por el mismo slot.
local spawnQueue = {}
task.spawn(function()
	while true do
		local ev = table.remove(spawnQueue, 1)
		if ev then
			local ok, err = pcall(spawnOrRefreshDancer, ev)
			if not ok then
				warn("[stage] spawn: " .. tostring(err))
			end
		else
			task.wait(0.05)
		end
	end
end)

-- Bucle HTTP Polling cada 1 segundo
task.spawn(function()
	local lastId = 0

	while true do
		local url = string.format("%s?since=%d", CONFIG.BRIDGE_URL, lastId)
		local ok, responseBody = pcall(function()
			return HttpService:GetAsync(url, true)
		end)

		if ok and type(responseBody) == "string" and responseBody ~= "" then
			local decodeOk, data = pcall(function()
				return HttpService:JSONDecode(responseBody)
			end)

			if decodeOk and type(data) == "table" and data.ok == true then
				if type(data.lastId) == "number" then
					if data.lastId < lastId then
						lastId = 0
					end
					if data.lastId > lastId then
						lastId = data.lastId
					end
				end

				if type(data.events) == "table" then
					for _, ev in ipairs(data.events) do
						if type(ev) == "table" then
							if type(ev.id) == "number" and ev.id > lastId then
								lastId = ev.id
							end
							table.insert(spawnQueue, ev)
						end
					end
				end
			end
		end

		task.wait(CONFIG.POLL_INTERVAL)
	end
end)

