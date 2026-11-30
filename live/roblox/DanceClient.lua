--[[
  Battle Mon · baile 67 procedural (cliente)
  Pega este LocalScript en StarterPlayer > StarterPlayerScripts.
  Anima a todos los modelos Dancer_* de BattleMonCrowd sin cargar assets.
]]

local RunService = game:GetService("RunService")
local Workspace = workspace

local models = {}
local nextScan = 0
local t = 0

local function scan()
  models = {}
  local folder = Workspace:FindFirstChild("BattleMonCrowd")
  if not folder then return end
  for _, m in ipairs(folder:GetChildren()) do
    if m:IsA("Model") and (m.Name:match("^Dancer_") or m.Name == "GiantHost") then
      local humanoid = m:FindFirstChildOfClass("Humanoid")
      if humanoid then
        local animator = humanoid:FindFirstChildOfClass("Animator")
        if animator then
          for _, track in ipairs(animator:GetPlayingAnimationTracks()) do
            pcall(function() track:Stop(0) end)
          end
        end
        table.insert(models, m)
      end
    end
  end
end

task.spawn(function()
  while true do
    scan()
    task.wait(1)
  end
end)

print("[Dance67] activo")

RunService.RenderStepped:Connect(function(dt)
  t += dt
  local beat = math.sin(t * math.pi * 2 * 1.7)
  local sway = math.sin(t * math.pi * 2 * 0.85)
  local bob = math.abs(math.sin(t * math.pi * 2 * 1.7))

  for _, m in ipairs(models) do
    local right = m:FindFirstChild("RightShoulder", true)
    local left = m:FindFirstChild("LeftShoulder", true)
    local waist = m:FindFirstChild("Waist", true)
    local neck = m:FindFirstChild("Neck", true)

    if right then
      right.Transform = CFrame.Angles(math.rad(85 * beat), 0, math.rad(15 * beat))
    end
    if left then
      left.Transform = CFrame.Angles(math.rad(-85 * beat), 0, math.rad(-15 * beat))
    end
    if waist then
      waist.Transform = CFrame.Angles(0, math.rad(10 * sway), math.rad(4 * beat))
    end
    if neck then
      neck.Transform = CFrame.Angles(math.rad(7 * beat), 0, 0)
    end
  end
end)
