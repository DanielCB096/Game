-- StarterPlayer/StarterPlayerScripts/DanceEngineClient.client.lua
-- Motor procedural de baile R15 vía Motor6D.Transform (60 FPS en cliente).
-- Patrones sincronizados que rotan cada 15 segundos: "67", "bounce", "wave", "hype".

local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")

-- ================= CONFIGURACIÓN DE RITMO =================
local BPM = 124
local BEAT_FREQ = BPM / 60 -- ~2.066 beats por segundo
local PATTERN_DURATION = 15.0 -- Rotación cada 15 segundos
local PATTERNS = { "67", "bounce", "wave", "hype" }

-- ================= REGISTRO DE RIGS CACHEADOS =================
-- Evita buscar Motor6D cada frame; cachea referencias por modelo
local activeRigs = {} -- [Model] = { joints = { [jointName] = Motor6D }, phase = number, isGiant = boolean }

local REQUIRED_JOINTS = {
	"Root",
	"Waist",
	"Neck",
	"LeftShoulder",
	"RightShoulder",
	"LeftElbow",
	"RightElbow",
	"LeftHip",
	"RightHip",
	"LeftKnee",
	"RightKnee",
}

-- R6 usa otros nombres de Motor6D: se aliasan para que el mismo baile funcione.
local JOINT_ALIASES = {
	["RootJoint"] = "Root",
	["Left Shoulder"] = "LeftShoulder",
	["Right Shoulder"] = "RightShoulder",
	["Left Hip"] = "LeftHip",
	["Right Hip"] = "RightHip",
}

local reportedRig = true -- diagnóstico desactivado

local function cacheRig(model)
	if not model or not model:IsA("Model") then
		return
	end
	if activeRigs[model] then
		return
	end

	local joints = {}
	local foundCount = 0

	for _, desc in ipairs(model:GetDescendants()) do
		if desc:IsA("Motor6D") then
			local alias = JOINT_ALIASES[desc.Name]
			if alias then
				joints[alias] = desc
			else
				joints[desc.Name] = desc
			end
			foundCount += 1
		end
	end

	if foundCount == 0 then
		return
	end

	

	activeRigs[model] = {
		joints = joints,
		phase = tonumber(model:GetAttribute("PhaseOffset")) or 0,
		isGiant = (model.Name == "GiantHost"),
	}
end

local function uncacheRig(model)
	activeRigs[model] = nil
end

local function bindStageListeners()
	local stage = Workspace:WaitForChild("TikTokStage")
	local dancersFolder = stage:WaitForChild("Dancers")

	local giant = stage:FindFirstChild("GiantHost")
	if giant then
		cacheRig(giant)
	end

	stage.ChildAdded:Connect(function(child)
		if child.Name == "GiantHost" then
			task.wait(0.1)
			cacheRig(child)
		end
	end)

	stage.ChildRemoved:Connect(function(child)
		uncacheRig(child)
	end)

	for _, dancer in ipairs(dancersFolder:GetChildren()) do
		cacheRig(dancer)
	end

	dancersFolder.ChildAdded:Connect(function(child)
		task.wait(0.1)
		cacheRig(child)
	end)

	dancersFolder.ChildRemoved:Connect(function(child)
		uncacheRig(child)
	end)
end

-- ================= PATRONES PROCEDURALES R15 =================
local rad = math.rad
local sin = math.sin
local cos = math.cos
local abs = math.abs
local clamp = math.clamp

local function applyPose(joints, pose)
	for name, cf in pairs(pose) do
		local motor = joints[name]
		if motor then
			motor.Transform = cf
		end
	end
end

-- Patrón 1: Estilo viral "67" (brazos alternando subida/bajada tipo balanza, codos flexionados, cadera y cabeceo marcados)
local function evalPattern67(t, phase)
	local beat = (t * BEAT_FREQ * math.pi)
	local alt = sin(beat) -- Alternancia izquierda/derecha (-1 a +1)
	local doubleBounce = abs(sin(beat)) -- Rebote en cada tiempo (0 a 1)
	local microHead = sin(beat * 2)

	-- Brazos alternando arriba/abajo al frente como el gesto "6-7"
	local leftLift = rad(48 + alt * 34)
	local rightLift = rad(48 - alt * 34)

	local hipSway = sin(beat) * rad(11)
	local bodyDrop = -doubleBounce * 0.22

	return {
		Root = CFrame.new(sin(beat) * 0.14, bodyDrop, 0) * CFrame.Angles(rad(4), hipSway, -hipSway * 0.6),
		Waist = CFrame.Angles(rad(6 + doubleBounce * 6), -hipSway * 0.7, sin(beat) * rad(9)),
		Neck = CFrame.Angles(rad(-8 + microHead * 7), sin(beat) * rad(10), -sin(beat) * rad(6)),

		LeftShoulder = CFrame.Angles(leftLift, rad(12), rad(-16 - alt * 12)),
		RightShoulder = CFrame.Angles(rightLift, rad(-12), rad(16 - alt * 12)),

		-- Antebrazos hacia adelante con palmas/manos alternando altura
		LeftElbow = CFrame.Angles(rad(68 + alt * 22), 0, 0),
		RightElbow = CFrame.Angles(rad(68 - alt * 22), 0, 0),

		-- Flexión de rodillas sincronizada con el rebote
		LeftHip = CFrame.Angles(rad(doubleBounce * 18), 0, rad(-4)),
		RightHip = CFrame.Angles(rad(doubleBounce * 18), 0, rad(4)),
		LeftKnee = CFrame.Angles(rad(-doubleBounce * 34), 0, 0),
		RightKnee = CFrame.Angles(rad(-doubleBounce * 34), 0, 0),
	}
end

-- Patrón 2: "bounce" (rebote hip-hop rítmico con braceo cruzado y groove de cuello)
local function evalPatternBounce(t, phase)
	local beat = t * BEAT_FREQ * math.pi
	local bounce = abs(sin(beat))
	local sway = sin(beat * 0.5)

	return {
		Root = CFrame.new(sway * 0.25, -bounce * 0.32, 0) * CFrame.Angles(rad(7), sway * rad(14), sway * rad(5)),
		Waist = CFrame.Angles(rad(8 * bounce), -sway * rad(10), -sway * rad(6)),
		Neck = CFrame.Angles(rad(-10 + bounce * 12), sway * rad(8), 0),

		LeftShoulder = CFrame.Angles(rad(35 + sin(beat) * 28), rad(18), rad(-22)),
		RightShoulder = CFrame.Angles(rad(35 - sin(beat) * 28), rad(-18), rad(22)),
		LeftElbow = CFrame.Angles(rad(82), 0, 0),
		RightElbow = CFrame.Angles(rad(82), 0, 0),

		LeftHip = CFrame.Angles(rad(bounce * 26), 0, rad(-6)),
		RightHip = CFrame.Angles(rad(bounce * 26), 0, rad(6)),
		LeftKnee = CFrame.Angles(rad(-bounce * 48), 0, 0),
		RightKnee = CFrame.Angles(rad(-bounce * 48), 0, 0),
	}
end

-- Patrón 3: "wave" (ola sincronizada de izquierda a derecha usando phase por columna/slot)
local function evalPatternWave(t, phase)
	local beat = (t * BEAT_FREQ * math.pi) - (phase * 2.2)
	local wave = sin(beat)
	local lift = clamp(wave, -0.3, 1.0)

	return {
		Root = CFrame.new(0, lift * 0.28, 0) * CFrame.Angles(0, wave * rad(16), wave * rad(8)),
		Waist = CFrame.Angles(rad(lift * 12), wave * rad(12), wave * rad(10)),
		Neck = CFrame.Angles(rad(-lift * 14), 0, -wave * rad(8)),

		LeftShoulder = CFrame.Angles(rad(25 + lift * 115), 0, rad(-20 - lift * 25)),
		RightShoulder = CFrame.Angles(rad(25 + lift * 115), 0, rad(20 + lift * 25)),
		LeftElbow = CFrame.Angles(rad(35 - lift * 20), 0, 0),
		RightElbow = CFrame.Angles(rad(35 - lift * 20), 0, 0),

		LeftHip = CFrame.Angles(rad(max(0, -wave) * 18), 0, rad(-4)),
		RightHip = CFrame.Angles(rad(max(0, -wave) * 18), 0, rad(4)),
		LeftKnee = CFrame.Angles(rad(-max(0, -wave) * 32), 0, 0),
		RightKnee = CFrame.Angles(rad(-max(0, -wave) * 32), 0, 0),
	}
end

-- Patrón 4: "hype" (celebración enérgica con brazos arriba y giro alternado de torso)
local function evalPatternHype(t, phase)
	local beat = t * BEAT_FREQ * math.pi * 1.15
	local bounce = abs(sin(beat))
	local twist = sin(beat)

	return {
		Root = CFrame.new(0, bounce * 0.24, 0) * CFrame.Angles(rad(-4), twist * rad(20), 0),
		Waist = CFrame.Angles(rad(-6), twist * rad(16), twist * rad(8)),
		Neck = CFrame.Angles(rad(-12 + bounce * 10), -twist * rad(12), 0),

		LeftShoulder = CFrame.Angles(rad(135 + twist * 22), rad(10), rad(-28)),
		RightShoulder = CFrame.Angles(rad(135 - twist * 22), rad(-10), rad(28)),
		LeftElbow = CFrame.Angles(rad(32 - twist * 18), 0, 0),
		RightElbow = CFrame.Angles(rad(32 + twist * 18), 0, 0),

		LeftHip = CFrame.Angles(rad((1 - bounce) * 20), 0, rad(-5)),
		RightHip = CFrame.Angles(rad((1 - bounce) * 20), 0, rad(5)),
		LeftKnee = CFrame.Angles(rad(-(1 - bounce) * 38), 0, 0),
		RightKnee = CFrame.Angles(rad(-(1 - bounce) * 38), 0, 0),
	}
end

-- ================= LOOP PRINCIPAL RENDERSTEPPED =================
task.spawn(bindStageListeners)

RunService.RenderStepped:Connect(function()
	local now = Workspace:GetServerTimeNow()
	local patternIndex = (math.floor(now / PATTERN_DURATION) % #PATTERNS) + 1
	local currentPattern = PATTERNS[patternIndex]

	for model, rig in pairs(activeRigs) do
		if model.Parent then
			local pose
			if currentPattern == "67" then
				pose = evalPattern67(now, rig.phase)
			elseif currentPattern == "bounce" then
				pose = evalPatternBounce(now, rig.phase)
			elseif currentPattern == "wave" then
				pose = evalPatternWave(now, rig.phase)
			else
				pose = evalPatternHype(now, rig.phase)
			end

			applyPose(rig.joints, pose)
		else
			activeRigs[model] = nil
		end
	end
end)
