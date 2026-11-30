--[[
  Battle Mon · cámara fija para el club
  Pega este LocalScript en StarterPlayer > StarterPlayerScripts.
]]

local RunService = game:GetService("RunService")
local Players = game:GetService("Players")

local target = CFrame.lookAt(Vector3.new(0, 8, 32), Vector3.new(0, 5, 0))
local fov = 60

local function getCamera()
  local cam = workspace.CurrentCamera
  while not cam do
    workspace:GetPropertyChangedSignal("CurrentCamera"):Wait()
    cam = workspace.CurrentCamera
  end
  return cam
end

print("[FixedCamera] iniciando para", Players.LocalPlayer and Players.LocalPlayer.Name or "cliente")
getCamera()

pcall(function()
  RunService:UnbindFromRenderStep("ClubFixedCam")
end)

RunService:BindToRenderStep("ClubFixedCam", Enum.RenderPriority.Camera.Value + 10, function()
  local cam = workspace.CurrentCamera
  if not cam then return end
  cam.CameraType = Enum.CameraType.Scriptable
  cam.CFrame = target
  cam.FieldOfView = fov
end)

print("[FixedCamera] cámara fija activa")

pcall(function()
  local sg = game:GetService("StarterGui")
  sg:SetCoreGuiEnabled(Enum.CoreGuiType.All, false)
  sg:SetCore("TopbarEnabled", false)
end)
