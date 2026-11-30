if game:GetService("RunService"):IsRunning() then print("DETENTE: pulsa Shift+F5 antes") return end
local h = game:GetService("HttpService")
h.HttpEnabled = true
local ws = workspace
ws.StreamingEnabled = false
local b = ws:FindFirstChild("Baseplate")
if b then b:Destroy() end
for _, n in ipairs({ "BattleMonClub", "BattleMonCrowd", "TikTokStage" }) do
	local f = ws:FindFirstChild(n)
	if f then f:Destroy() end
end
for _, p in ipairs(ws:GetChildren()) do
	if p:IsA("SpawnLocation") then p:Destroy() end
end
local ss = game:GetService("ServerScriptService")
for _, n in ipairs({ "ClubServer", "TikTokLiveStageServer" }) do
	local x = ss:FindFirstChild(n)
	if x then x:Destroy() end
end
local s = Instance.new("Script")
s.Name = "TikTokLiveStageServer"
s.Source = h:GetAsync("http://127.0.0.1:8787/roblox/TikTokLiveStageServer.lua")
s.Parent = ss
local sp = game:GetService("StarterPlayer").StarterPlayerScripts
for _, n in ipairs({ "CameraClient", "DanceClient", "TikTokStageClient", "DanceEngineClient" }) do
	local x = sp:FindFirstChild(n)
	if x then x:Destroy() end
end
local c = Instance.new("LocalScript")
c.Name = "TikTokStageClient"
c.Source = h:GetAsync("http://127.0.0.1:8787/roblox/TikTokStageClient.lua")
c.Parent = sp
local d = Instance.new("LocalScript")
d.Name = "DanceEngineClient"
d.Source = h:GetAsync("http://127.0.0.1:8787/roblox/DanceEngineClient.lua")
d.Parent = sp
pcall(function()
	h:PostAsync("http://127.0.0.1:8787/studio/report", h:JSONEncode({ kind = "commandbar", message = "install ok" }), Enum.HttpContentType.ApplicationJson)
end)
print("Gemini instalado")

-- Entrar en Play desde la Command Bar (F5 depende del foco de la ventana).
task.spawn(function()
	task.wait(0.4)
	local ok, err = pcall(function()
		game:GetService("StudioTestService"):ExecutePlayModeAsync({})
	end)
	if not ok then
		warn("[install] no se pudo iniciar Play: " .. tostring(err))
	end
end)
