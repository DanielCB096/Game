--[[
  Battle Mon · Crowd Stage (Roblox local)
  Pega este script en ServerScriptService.
  Requisitos: Game Settings > Security > Allow HTTP Requests.
]]

local Players = game:GetService("Players")
local HttpService = game:GetService("HttpService")
local Lighting = game:GetService("Lighting")
local Workspace = workspace

local BRIDGE = "http://127.0.0.1:8787"
local MAX_DANCERS = 24
local TTL = 600
local DANCE_ID = "rbxassetid://507771019"
local COLS = 4
local ROWS = 6

Players.CharacterAutoLoads = false
Workspace.StreamingEnabled = false

-- ------------------------------------------------------------------
-- Limpiar y construir escenario
-- ------------------------------------------------------------------
local old = Workspace:FindFirstChild("BattleMonClub")
if old then old:Destroy() end
local oldCrowd = Workspace:FindFirstChild("BattleMonCrowd")
if oldCrowd then oldCrowd:Destroy() end
local base = Workspace:FindFirstChild("Baseplate")
if base then base:Destroy() end
local spawn = Workspace:FindFirstChildOfClass("SpawnLocation")
if spawn then spawn:Destroy() end

local crowd = Instance.new("Folder")
crowd.Name = "BattleMonCrowd"
crowd.Parent = Workspace

local function part(props)
  local p = Instance.new("Part")
  p.Anchored = true
  p.CanCollide = false
  p.Material = Enum.Material.SmoothPlastic
  p.TopSurface = Enum.SurfaceType.Smooth
  p.BottomSurface = Enum.SurfaceType.Smooth
  for k, v in pairs(props) do p[k] = v end
  p.Parent = crowd
  return p
end

-- Piso
part({ Size = Vector3.new(100, 1, 80), Position = Vector3.new(0, 0.5, 0), Color = Color3.fromRGB(8, 8, 18) })

-- Cuadrícula neón
for x = -48, 48, 4 do
  local color = (math.floor((x + 48) / 4) % 2 == 0) and Color3.fromRGB(255, 0, 160) or Color3.fromRGB(0, 220, 255)
  part({ Size = Vector3.new(0.12, 0.08, 80), Position = Vector3.new(x, 1.04, 0), Material = Enum.Material.Neon, Color = color })
end
for z = -38, 38, 4 do
  local color = (math.floor((z + 38) / 4) % 2 == 0) and Color3.fromRGB(0, 220, 255) or Color3.fromRGB(255, 0, 160)
  part({ Size = Vector3.new(100, 0.08, 0.12), Position = Vector3.new(0, 1.05, z), Material = Enum.Material.Neon, Color = color })
end
part({ Size = Vector3.new(100, 0.15, 0.5), Position = Vector3.new(0, 1.1, -40), Material = Enum.Material.Neon, Color = Color3.fromRGB(0, 220, 255) })
part({ Size = Vector3.new(0.5, 0.15, 80), Position = Vector3.new(-50, 1.1, 0), Material = Enum.Material.Neon, Color = Color3.fromRGB(255, 0, 160) })
part({ Size = Vector3.new(0.5, 0.15, 80), Position = Vector3.new(50, 1.1, 0), Material = Enum.Material.Neon, Color = Color3.fromRGB(255, 0, 160) })

-- Día
Lighting.Brightness = 2.2
Lighting.Ambient = Color3.fromRGB(150, 165, 195)
Lighting.OutdoorAmbient = Color3.fromRGB(175, 195, 225)
Lighting.ClockTime = 14
Lighting.FogEnd = 600
Lighting.ExposureCompensation = 0.1
local atmos = Lighting:FindFirstChildOfClass("Atmosphere")
if atmos then atmos:Destroy() end
local clouds = Lighting:FindFirstChildOfClass("Clouds")
if not clouds then
  clouds = Instance.new("Clouds")
  clouds.Parent = Lighting
end
clouds.Cover = 0.4
clouds.Density = 0.3

-- ------------------------------------------------------------------
-- Slots de la multitud
-- ------------------------------------------------------------------
local padCFrames = {}
for row = 1, ROWS do
  for col = 1, COLS do
    local x = (col - (COLS + 1) / 2) * 3.4 + (row % 2) * 1.7
    local z = 10 - (row - 1) * 3.8
    local pos = Vector3.new(x, 1.2, z)
    table.insert(padCFrames, CFrame.lookAt(pos, Vector3.new(x, 1.2, 32)))

    part({
      Size = Vector3.new(0.2, 3.6, 3.6),
      CFrame = CFrame.new(x, 1.12, z) * CFrame.Angles(0, 0, math.pi / 2),
      Material = Enum.Material.Neon,
      Color = Color3.fromRGB(255, 0, 160),
      Transparency = 0.62,
      Shape = Enum.PartType.Cylinder,
    })
  end
end

-- Avatar gigante al fondo
task.spawn(function()
  local ok, model = pcall(function()
    return Players:CreateHumanoidModelFromUserId(1)
  end)
  if not ok or not model then return end
  model.Name = "GiantHost"
  pcall(function() model:ScaleTo(4) end)
  local humanoid = model:FindFirstChildOfClass("Humanoid")
  if humanoid then
    humanoid.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
    humanoid.WalkSpeed = 0
    humanoid.JumpPower = 0
    humanoid.AutoRotate = false
    humanoid.BreakJointsOnDeath = false
  end
  local root = model:FindFirstChild("HumanoidRootPart") or model.PrimaryPart
  if root then root.Anchored = true end
  model:PivotTo(CFrame.new(0, 0, -32))
  model.Parent = crowd
end)

-- ------------------------------------------------------------------
-- Bailarines
-- ------------------------------------------------------------------
local dancers = {}
local slotOwner = {}

local function hashOf(text)
  local n = 0
  for i = 1, #text do n = (n * 31 + string.byte(text, i)) % 100000 end
  return n
end

local function colorFor(seed)
  local n = 0
  for i = 1, #seed do n = (n * 31 + string.byte(seed, i)) % 360 end
  return Color3.fromHSV(n / 360, 0.55, 0.75)
end

local function descriptionFor(seed)
  local d = Instance.new("HumanoidDescription")
  local c = colorFor(seed)
  d.HeadColor = c
  d.TorsoColor = c
  d.LeftArmColor = c
  d.RightArmColor = c
  d.LeftLegColor = c
  d.RightLegColor = c
  return d
end

local function clearDancer(id)
  local d = dancers[id]
  if not d then return end
  if d.model then d.model:Destroy() end
  if d.slot then slotOwner[d.slot] = nil end
  dancers[id] = nil
end

local function freeSlot()
  for i = 1, MAX_DANCERS do
    if not slotOwner[i] then return i end
  end
  local oldestId, oldest = nil, math.huge
  for id, d in pairs(dancers) do
    if d.lastSeen < oldest then
      oldest = d.lastSeen
      oldestId = id
    end
  end
  if oldestId then
    local slot = dancers[oldestId].slot
    clearDancer(oldestId)
    return slot
  end
  return 1
end

local function addNameTag(model, text)
  local head = model:FindFirstChild("Head")
  if not head then return nil end
  local gui = Instance.new("BillboardGui")
  gui.Name = "TikTokTag"
  gui.Size = UDim2.new(0, 250, 0, 58)
  gui.StudsOffset = Vector3.new(0, 2.5, 0)
  gui.AlwaysOnTop = true
  gui.MaxDistance = 160
  gui.Parent = head
  local label = Instance.new("TextLabel")
  label.Size = UDim2.fromScale(1, 1)
  label.BackgroundTransparency = 1
  label.Text = text
  label.TextColor3 = Color3.new(1, 1, 1)
  label.TextStrokeTransparency = 0.2
  label.TextScaled = true
  label.Font = Enum.Font.GothamBlack
  label.Parent = gui
  return label
end

local function startDance(humanoid)
  local animator = humanoid:FindFirstChildOfClass("Animator")
  if not animator then
    animator = Instance.new("Animator")
    animator.Parent = humanoid
  end
  local a = Instance.new("Animation")
  a.AnimationId = DANCE_ID
  local ok, track = pcall(function() return animator:LoadAnimation(a) end)
  if ok and track then
    track.Looped = true
    pcall(function() track:Play() end)
  end
end

local function spawnDancer(ev)
  local id = ev.user and ev.user.id
  if not id then return end

  local existing = dancers[id]
  if existing then
    if ev.robloxUserId and existing.robloxUserId ~= ev.robloxUserId then
      clearDancer(id)
    else
      existing.lastSeen = os.time()
      if existing.label then existing.label.Text = ev.user.nick or ev.user.handle or "Viewer" end
      return
    end
  end

  local slot = freeSlot()
  local model
  if ev.robloxUserId and ev.robloxUserId ~= "" then
    local ok, result = pcall(function()
      return Players:CreateHumanoidModelFromUserId(tonumber(ev.robloxUserId))
    end)
    if ok then model = result end
  end
  if not model then
    local ok, result = pcall(function()
      return Players:CreateHumanoidModelFromDescription(descriptionFor(id), Enum.HumanoidRigType.R15)
    end)
    if ok then model = result end
  end
  if not model then
    warn("[BattleMon] No se pudo crear el avatar de " .. tostring(ev.user.nick))
    return
  end

  model.Name = "Dancer_" .. tostring(id)
  local humanoid = model:FindFirstChildOfClass("Humanoid")
  if humanoid then
    humanoid.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
    humanoid.WalkSpeed = 0
    humanoid.JumpPower = 0
    humanoid.AutoRotate = false
    humanoid.BreakJointsOnDeath = false
  end
  local root = model:FindFirstChild("HumanoidRootPart") or model.PrimaryPart
  if root then root.Anchored = true end

  model:PivotTo(padCFrames[slot] * CFrame.new(0, 3, 0))
  model.Parent = crowd

  local label = addNameTag(model, ev.user.nick or ev.user.handle or "Viewer")
  -- El baile lo aplica DanceClient en el cliente para sincronizar toda la multitud.

  dancers[id] = {
    model = model,
    slot = slot,
    label = label,
    lastSeen = os.time(),
    robloxUserId = ev.robloxUserId or "",
  }
  slotOwner[slot] = id
end

local TIER_COLORS = {
  T1 = Color3.fromRGB(139, 233, 253),
  T2 = Color3.fromRGB(255, 209, 102),
  T3 = Color3.fromRGB(201, 167, 255),
  T4 = Color3.fromRGB(255, 157, 92),
  T5 = Color3.fromRGB(255, 77, 109),
}

local function handleEvent(ev)
  local kind = ev.kind
  if kind ~= "gift" and kind ~= "chat" and kind ~= "join" and kind ~= "follow" and kind ~= "share" and kind ~= "roblox" then
    return
  end
  spawnDancer(ev)
  if kind == "gift" and ev.user and ev.tier then
    local d = dancers[ev.user.id]
    local color = TIER_COLORS[ev.tier]
    if d and d.label and color then d.label.TextColor3 = color end
  end
end

task.spawn(function()
  while true do
    local now = os.time()
    for id, d in pairs(dancers) do
      if now - d.lastSeen > TTL then clearDancer(id) end
    end
    task.wait(5)
  end
end)

-- ------------------------------------------------------------------
-- Cola del bridge
-- ------------------------------------------------------------------
if not HttpService.HttpEnabled then
  warn("[BattleMon] Activa Game Settings > Security > Allow HTTP Requests.")
end

local lastId = 0
local warned = false

task.spawn(function()
  while true do
    local ok, result = pcall(function()
      return HttpService:GetAsync(BRIDGE .. "/roblox/queue?since=" .. tostring(lastId))
    end)
    if ok then
      warned = false
      local decoded = HttpService:JSONDecode(result)
      local newLast = tonumber(decoded.lastId) or lastId
      if newLast < lastId then lastId = 0 end
      lastId = newLast
      for _, ev in ipairs(decoded.events or {}) do
        local ok2, err = pcall(handleEvent, ev)
        if not ok2 then warn("[BattleMon] Evento inválido: " .. tostring(err)) end
      end
    elseif not warned then
      warned = true
      warn("[BattleMon] No conecta con el bridge. " .. tostring(result))
    end
    task.wait(1)
  end
end)
