import mongoose from "mongoose";
import { ErrorWithStatus } from "../../../common/middlewares/errorHandlerMiddleware";
import { User } from "../../users/users.model";
import { Project } from "../projects.model";
import { fetchSkillsOrFail } from "../utils/project.helpers";
import { CreatePositionDto, UpdatePositionDto } from "./positions.dto";
import { PopulatedPosition, PositionsMapper } from "./positions.mappers";
import { Position } from "./positions.model";

export default class PositionsService {
  
    private static validateId(id: string, label: string) {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            throw new ErrorWithStatus(400, `Invalid ${label} id`);
        }
    }

    private static async assertProjectOwner(projectId: string, userId: string) {
        this.validateId(projectId, "project");
        this.validateId(userId, "user");

        const project = await Project.findById(projectId);
        if (!project) throw new ErrorWithStatus(404, "Project not found");
        if (project.ownerId.toString() !== userId) throw new ErrorWithStatus(403, "Forbidden");
        return project;
    }

    static async createPosition(projectId: string, userId: string, dto: CreatePositionDto) {
        const project = await this.assertProjectOwner(projectId, userId);
        const abilityIds = dto.abilities.length > 0 ? await fetchSkillsOrFail(dto.abilities) : [];

        const position = await Position.create({
            projectId: project._id,
            ownerId: project.ownerId,
            role: dto.role,
            description: dto.description,
            abilities: abilityIds,
            applicants: [],
            assignedUserId: null,
            isOpen: true,
        });

        const populatedPosition = await Position.findById(position._id)
            .populate("abilities")
            .populate("applicants")
            .populate("assignedUserId");
        if (!populatedPosition) throw new ErrorWithStatus(404, "Position not found");

        return PositionsMapper.toPublicPosition(populatedPosition as unknown as PopulatedPosition, {
            includeApplicants: true,
        });
    }
    

    static async listProjectPositions(projectId: string, userId: string) {
        this.validateId(projectId, "project");
        this.validateId(userId, "user");

        const project = await Project.findById(projectId);
        if (!project) throw new ErrorWithStatus(404, "Project not found");
        const includeApplicants = project.ownerId.toString() === userId;

        const positions = await Position.find({ projectId: project._id })
            .populate("abilities")
            .populate("applicants")
            .populate("assignedUserId")
            .sort({ createdAt: -1 });

        return positions.map((position) => PositionsMapper.toPublicPosition(position as unknown as PopulatedPosition, {
            includeApplicants,
        }));
    }

    

    static async listOpenPositions() {
        const positions = await Position.find({
            isOpen: true,
            assignedUserId: null,
        })
            .populate("abilities")
            .populate("projectId", "title shortDescription ownerId status")
            .sort({ createdAt: -1 });
        

      return positions.map((position) => {
            const mapped = PositionsMapper.toPublicPosition(position as unknown as PopulatedPosition);
            const projectRef = position.projectId as unknown as {
                _id?: mongoose.Types.ObjectId;
                title?: string;
                shortDescription?: string;
                status?: string;
            } | null;

            return {
                ...mapped,
                project: projectRef?._id
                    ? {
                        id: projectRef._id.toString(),
                        title: projectRef.title ?? "",
                        shortDescription: projectRef.shortDescription ?? "",
                        status: projectRef.status ?? "",
                    }
                    : null,
            };
        });
    }

    static async applyToPosition(projectId: string, positionId: string, userId: string) {
        this.validateId(projectId, "project");
        this.validateId(positionId, "position");
        this.validateId(userId, "user");

        const project = await Project.findById(projectId);
        if (!project) throw new ErrorWithStatus(404, "Project not found");

        if (project.ownerId.toString() === userId) {
            throw new ErrorWithStatus(403, "Project owner cannot apply to own positions");
        }

        const applicant = await User.exists({ _id: userId });
        if (!applicant) throw new ErrorWithStatus(404, "User not found");

        const populatedPosition = await Position.findOneAndUpdate(
            {
                _id: positionId,
                projectId: project._id,
                isOpen: true,
                assignedUserId: null,
            },
            { $addToSet: { applicants: new mongoose.Types.ObjectId(userId) } },
            { new: true }
        )
            .populate("abilities")
            .populate("applicants")
            .populate("assignedUserId");

        if (!populatedPosition) {
            const position = await Position.findOne({ _id: positionId, projectId: project._id })
                .select("_id isOpen assignedUserId");
            if (!position) throw new ErrorWithStatus(404, "Position not found");
            throw new ErrorWithStatus(400, "Position is not open for applications");
        }

        return PositionsMapper.toPublicPosition(populatedPosition as unknown as PopulatedPosition);
    }

    static async updatePosition(projectId: string, positionId: string, userId: string, dto: UpdatePositionDto) {
        const project = await this.assertProjectOwner(projectId, userId);
        this.validateId(positionId, "position");

        const position = await Position.findOne({ _id: positionId, projectId: project._id });
        if (!position) throw new ErrorWithStatus(404, "Position not found");

        if (position.assignedUserId?.toString() === project.ownerId.toString()) {
            throw new ErrorWithStatus(403, "You cannot update your own position");
        }

        if (dto.role !== undefined) position.role = dto.role;
        if (dto.description !== undefined) position.description = dto.description;

        if (dto.abilities !== undefined) {
            const abilityIds = dto.abilities.length > 0 ? await fetchSkillsOrFail(dto.abilities) : [];
            position.abilities = abilityIds;
        }

        if (dto.assignedUserId !== undefined) {
            if (dto.assignedUserId === null) {
                position.assignedUserId = null;
                position.isOpen = dto.isOpen ?? true;
            } else {
                this.validateId(dto.assignedUserId, "assigned user");
                if (dto.assignedUserId === project.ownerId.toString()) {
                    throw new ErrorWithStatus(403, "You cannot assign the project owner");
                }

                const assignedUser = await User.findById(dto.assignedUserId);
                if (!assignedUser) throw new ErrorWithStatus(404, "User not found");

                const hasApplied = position.applicants.some((applicantId) => applicantId.toString() === dto.assignedUserId);
                if (!hasApplied) {
                    throw new ErrorWithStatus(400, "User must apply before assignment");
                }

                position.assignedUserId = assignedUser._id;
                position.isOpen = false;
            }
        } else if (dto.isOpen !== undefined) {
            position.isOpen = dto.isOpen;
            if (dto.isOpen) position.assignedUserId = null;
        }

        await position.save();

        const populatedPosition = await Position.findById(position._id)
            .populate("abilities")
            .populate("applicants")
            .populate("assignedUserId");
        if (!populatedPosition) throw new ErrorWithStatus(404, "Position not found");

        return PositionsMapper.toPublicPosition(populatedPosition as unknown as PopulatedPosition, {
            includeApplicants: true,
        });
    }

    static async deletePosition(projectId: string, positionId: string, userId: string) {
        const project = await this.assertProjectOwner(projectId, userId);
        this.validateId(positionId, "position");

        const position = await Position.findOne({ _id: positionId, projectId: project._id });
        if (!position) throw new ErrorWithStatus(404, "Position not found");

        if (position.assignedUserId?.toString() === project.ownerId.toString()) {
            throw new ErrorWithStatus(403, "You cannot delete your own position");
        }

        await Position.deleteOne({ _id: position._id });

        return { success: true };
    }
}
