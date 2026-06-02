import { ISkill } from "../../skills/skills.model";
import { IUser } from "../../users/users.model";
import { UserMapper } from "../../users/users.mappers";

export type PopulatedPosition = {
    _id: any;
    id?: any;
    projectId: any;
    ownerId: any;
    role: string;
    description: string;
    abilities: ISkill[];
    applicants: IUser[];
    assignedUserId: IUser | null;
    isOpen: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export type PublicPositionDto = {
    id: string;
    projectId: string;
    ownerId: string;
    role: string;
    description: string;
    abilities: Array<{
        id: string;
        name: string;
    }>;
    applicantsCount: number;
    applicants?: ReturnType<typeof UserMapper.toShortUser>[];
    assignedUser: ReturnType<typeof UserMapper.toShortUser> | null;
    isOpen: boolean;
    status: "Open" | "Assigned" | "Closed";
    createdAt: Date;
    updatedAt: Date;
}

type PublicPositionOptions = {
    includeApplicants?: boolean;
}

function getEntityId(value: any): string {
    if (typeof value === "string") return value;
    if (value?._id) return value._id.toString();
    return value?.toString?.() ?? "";
}

export class PositionsMapper {
    static toPublicPosition(position: PopulatedPosition, options: PublicPositionOptions = {}): PublicPositionDto {
        const status: PublicPositionDto["status"] = position.assignedUserId
            ? "Assigned"
            : position.isOpen
                ? "Open"
                : "Closed";

        const baseDto: PublicPositionDto = {
            id: (position.id ?? position._id).toString(),
            projectId: getEntityId(position.projectId),
            ownerId: getEntityId(position.ownerId),
            role: position.role,
            description: position.description,
            abilities: position.abilities.map((skill: ISkill) => ({
                id: skill._id.toString(),
                name: skill.name,
            })),
            applicantsCount: position.applicants?.length ?? 0,
            assignedUser: position.assignedUserId ? UserMapper.toShortUser(position.assignedUserId) : null,
            isOpen: position.isOpen,
            status,
            createdAt: position.createdAt,
            updatedAt: position.updatedAt,
        };

        if (options.includeApplicants) {
            baseDto.applicants = (position.applicants ?? []).map((user: IUser) => UserMapper.toShortUser(user));
        }

        return baseDto;
    }
}
