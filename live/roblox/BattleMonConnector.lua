-- BattleMon Studio Connector
-- Plugin local: consulta el bridge y ejecuta limpieza, instalación y Play.
-- No contiene comandos arbitrarios: solo install, play, stop y status.

local HttpService = game:GetService("HttpService")
local StudioTestService = nil
pcall(function()
  StudioTestService = game:GetService("StudioTestService")
end)
local BASE = "http://127.0.0.1:8787"
local last = 0

local LogService = game:GetService("LogService")
local ScriptContext = game:GetService("ScriptContext")

local function postReport(payload)
  pcall(function()
    local stage = workspace:FindFirstChild("TikTokStage")
    payload.stage = stage ~= nil
    payload.stageChildren = stage and #stage:GetChildren() or 0
    payload.ts = os.time()
    HttpService:PostAsync(BASE .. "/studio/report", HttpService:JSONEncode(payload), Enum.HttpContentType.ApplicationJson)
  end)
end

LogService.MessageOut:Connect(function(message, messageType)
  if messageType == Enum.MessageType.MessageError or messageType == Enum.MessageType.MessageWarning then
    postReport({ kind = "log", level = tostring(messageType), message = tostring(message) })
  end
end)

ScriptContext.Error:Connect(function(message, stack)
  postReport({ kind = "error", message = tostring(message), stack = tostring(stack) })
end)

postReport({ kind = "boot", message = "connector cargado" })

local function get(path)
  return HttpService:GetAsync(BASE .. path, true)
end

-- Arrancar desde el último comando ya emitido: evita reproducir install/play viejos al abrir Studio.
pcall(function()
  local boot = HttpService:JSONDecode(HttpService:GetAsync(BASE .. "/studio/next?since=0", true))
  last = tonumber(boot.lastId) or 0
end)

local function install()
  pcall(function()
    HttpService.HttpEnabled = true
  end)
  if StudioTestService and StudioTestService.EditModeActive == false then
    postReport({ kind = "install", message = "en Play: detén con Shift+F5 y reintenta" })
    return
  end
  local ss = game:GetService("ServerScriptService")
  for _, n in ipairs({ "ClubServer", "TikTokLiveStageServer" }) do
    local x = ss:FindFirstChild(n)
    if x then x:Destroy() end
  end

  local server = Instance.new("Script")
  server.Name = "TikTokLiveStageServer"
  server.Source = get("/roblox/TikTokLiveStageServer.lua")
  server.Parent = ss

  local sp = game:GetService("StarterPlayer").StarterPlayerScripts
  for _, n in ipairs({ "CameraClient", "DanceClient", "TikTokStageClient", "DanceEngineClient" }) do
    local x = sp:FindFirstChild(n)
    if x then x:Destroy() end
  end

  local client = Instance.new("LocalScript")
  client.Name = "TikTokStageClient"
  client.Source = get("/roblox/TikTokStageClient.lua")
  client.Parent = sp

  local dance = Instance.new("LocalScript")
  dance.Name = "DanceEngineClient"
  dance.Source = get("/roblox/DanceEngineClient.lua")
  dance.Parent = sp

  for _, n in ipairs({ "BattleMonClub", "BattleMonCrowd", "TikTokStage" }) do
    local f = workspace:FindFirstChild(n)
    if f then f:Destroy() end
  end

  workspace.StreamingEnabled = false
  print("[BattleMon] connector: escena instalada")
  local stage = workspace:FindFirstChild("TikTokStage")
  postReport({ kind = "install", message = "escena instalada", children = stage and #stage:GetChildren() or 0 })
end

local function play()
  if not StudioTestService then
    warn("[BattleMon] connector: StudioTestService no disponible")
    postReport({ kind = "play", message = "StudioTestService no disponible" })
    return
  end
  if StudioTestService.EditModeActive == false then
    postReport({ kind = "play", message = "ya está en Play" })
    return
  end
  postReport({ kind = "play", message = "iniciando play" })
  task.spawn(function()
    local ok, err = pcall(function()
      StudioTestService:ExecutePlayModeAsync({})
    end)
    if not ok then
      warn("[BattleMon] connector play: " .. tostring(err))
    end
  end)
end

local function stop()
  if not StudioTestService then return end
  local ok = pcall(function()
    StudioTestService:LeaveTest()
  end)
  if not ok then
    pcall(function()
      StudioTestService:EndTest(nil)
    end)
  end
end

task.spawn(function()
  while true do
    local ok, res = pcall(get, "/studio/next?since=" .. tostring(last))
    if ok then
      local decodedOk, data = pcall(function()
        return HttpService:JSONDecode(res)
      end)
      if decodedOk and type(data) == "table" then
        for _, cmd in ipairs(data.commands or {}) do
          last = tonumber(cmd.id) or last
          if cmd.name == "install" then
            install()
          elseif cmd.name == "play" then
            play()
          elseif cmd.name == "stop" then
            stop()
          elseif cmd.name == "status" then
            print("[BattleMon] connector activo")
            postReport({ kind = "status", message = "activo" })
          end
        end
      end
    end
    task.wait(1)
  end
end)

print("[BattleMon] connector listo")
