-- StarterPlayer/StarterPlayerScripts/TikTokStageClient.client.lua
-- Fija la cámara frontal para formato vertical 9:16 y crea el HUD limpio del LIVE.

local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local Workspace = game:GetService("Workspace")

local localPlayer = Players.LocalPlayer

-- ================= CONFIGURACI�ON UI =================
local HOST_TITLE = "BAILA CON TU AVATAR DE ROBLOX"
local HOST_SUB = "@danielcb0096 · fiesta en vivo"
local BOTTOM_CTA = "COMENTA:  <font color=\"#00F0FF\">!rbx TU_USUARIO</font>"
local BOTTOM_HINT = "bailas con tu avatar real · sin Roblox, solo comenta"
local DEFAULT_CAM_POS = Vector3.new(0, 13, -16.5)
local DEFAULT_CAM_LOOK = Vector3.new(0, 1.8, 14)

-- ================= OCULTAR OVERLAYS POR DEFECTO DE ROBLOX =================
pcall(function()
	StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, false)
end)

-- ================= CÁMARA FRONTAL FIJA =================
local function lockCamera()
	local cam = Workspace.CurrentCamera
	if not cam then
		return
	end

	cam.CameraType = Enum.CameraType.Scriptable
	-- FOV ligeramente cerrado (52) para encuadre vertical 9:16 sin distorsión lateral
	cam.FieldOfView = 64

	local stage = Workspace:FindFirstChild("TikTokStage")
	local anchor = stage and stage:FindFirstChild("CameraAnchor")
	if anchor and anchor:IsA("BasePart") then
		cam.CFrame = anchor.CFrame
	else
		cam.CFrame = CFrame.lookAt(DEFAULT_CAM_POS, DEFAULT_CAM_LOOK)
	end
end

RunService:BindToRenderStep("TikTokFixedCamera", Enum.RenderPriority.Camera.Value + 10, lockCamera)

-- ================= UI OVERLAY (BANNER SUPERIOR + CTA INFERIOR) =================
local function buildStageUI()
	local playerGui = localPlayer:WaitForChild("PlayerGui")

	local old = playerGui:FindFirstChild("TikTokLiveHUD")
	if old then
		old:Destroy()
	end

	local screenGui = Instance.new("ScreenGui")
	screenGui.Name = "TikTokLiveHUD"
	screenGui.IgnoreGuiInset = true
	screenGui.ResetOnSpawn = false
	screenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	screenGui.Parent = playerGui

	-- Contenedor centrado 9:16 (adaptable a ventana vertical de OBS / TikTok LIVE Studio)
	local safeFrame = Instance.new("Frame")
	safeFrame.Name = "VerticalSafeArea"
	safeFrame.AnchorPoint = Vector2.new(0.5, 0.5)
	safeFrame.Position = UDim2.fromScale(0.5, 0.5)
	safeFrame.Size = UDim2.fromScale(1, 1)
	safeFrame.BackgroundTransparency = 1
	safeFrame.Parent = screenGui

	local aspect = Instance.new("UIAspectRatioConstraint")
	aspect.AspectRatio = 9 / 16
	aspect.AspectType = Enum.AspectType.FitWithinMaxSize
	aspect.DominantAxis = Enum.DominantAxis.Height
	aspect.Parent = safeFrame

	-- Banner Superior (título del LIVE)
	local topBanner = Instance.new("Frame")
	topBanner.Name = "TopHostBanner"
	topBanner.AnchorPoint = Vector2.new(0.5, 0)
	topBanner.Position = UDim2.new(0.5, 0, 0.035, 0)
	topBanner.Size = UDim2.new(0.92, 0, 0.098, 0)
	topBanner.BackgroundColor3 = Color3.fromRGB(16, 14, 32)
	topBanner.BackgroundTransparency = 0.12
	topBanner.BorderSizePixel = 0
	topBanner.Parent = safeFrame

	local topCorner = Instance.new("UICorner")
	topCorner.CornerRadius = UDim.new(0.32, 0)
	topCorner.Parent = topBanner

	local topStroke = Instance.new("UIStroke")
	topStroke.Thickness = 3
	topStroke.Color = Color3.fromRGB(255, 42, 165)
	topStroke.Parent = topBanner

	local topGrad = Instance.new("UIGradient")
	topGrad.Color = ColorSequence.new({
		ColorSequenceKeypoint.new(0, Color3.fromRGB(255, 42, 165)),
		ColorSequenceKeypoint.new(1, Color3.fromRGB(0, 240, 255)),
	})
	topGrad.Parent = topStroke

	local hostLabel = Instance.new("TextLabel")
	hostLabel.Name = "HostNameLabel"
	hostLabel.Size = UDim2.new(1, -28, 0.58, 0)
	hostLabel.Position = UDim2.fromOffset(14, 8)
	hostLabel.BackgroundTransparency = 1
	hostLabel.Font = Enum.Font.GothamBlack
	hostLabel.TextScaled = true
	hostLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
	hostLabel.Text = HOST_TITLE
	hostLabel.Parent = topBanner

	-- Línea secundaria: canal y estado
	local hostSub = Instance.new("TextLabel")
	hostSub.Name = "HostSubLabel"
	hostSub.Size = UDim2.new(1, -28, 0.3, 0)
	hostSub.Position = UDim2.new(0, 14, 0.64, 0)
	hostSub.BackgroundTransparency = 1
	hostSub.Font = Enum.Font.GothamMedium
	hostSub.TextScaled = true
	hostSub.TextColor3 = Color3.fromRGB(255, 170, 220)
	hostSub.Text = HOST_SUB
	hostSub.Parent = topBanner

	-- Banner Inferior: instrucción clara de cómo unirse
	local bottomBanner = Instance.new("Frame")
	bottomBanner.Name = "BottomJoinBanner"
	bottomBanner.AnchorPoint = Vector2.new(0.5, 1)
	bottomBanner.Position = UDim2.new(0.5, 0, 0.955, 0)
	bottomBanner.Size = UDim2.new(0.94, 0, 0.115, 0)
	bottomBanner.BackgroundColor3 = Color3.fromRGB(12, 14, 28)
	bottomBanner.BackgroundTransparency = 0.08
	bottomBanner.BorderSizePixel = 0
	bottomBanner.Parent = safeFrame

	local botCorner = Instance.new("UICorner")
	botCorner.CornerRadius = UDim.new(0.28, 0)
	botCorner.Parent = bottomBanner

	local botStroke = Instance.new("UIStroke")
	botStroke.Thickness = 3
	botStroke.Color = Color3.fromRGB(0, 240, 255)
	botStroke.Parent = bottomBanner

	local ctaLabel = Instance.new("TextLabel")
	ctaLabel.Name = "JoinPromptLabel"
	ctaLabel.Size = UDim2.new(1, -28, 0.55, 0)
	ctaLabel.Position = UDim2.fromOffset(14, 10)
	ctaLabel.BackgroundTransparency = 1
	ctaLabel.Font = Enum.Font.GothamBlack
	ctaLabel.TextScaled = true
	ctaLabel.RichText = true
	ctaLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
	ctaLabel.Text = BOTTOM_CTA
	ctaLabel.Parent = bottomBanner

	local subLabel = Instance.new("TextLabel")
	subLabel.Name = "JoinHintLabel"
	subLabel.Size = UDim2.new(1, -28, 0.32, 0)
	subLabel.Position = UDim2.new(0, 14, 0.58, 0)
	subLabel.BackgroundTransparency = 1
	subLabel.Font = Enum.Font.GothamMedium
	subLabel.TextScaled = true
	subLabel.TextColor3 = Color3.fromRGB(170, 232, 245)
	subLabel.Text = BOTTOM_HINT
	subLabel.Parent = bottomBanner
end

buildStageUI()

