export type FullProjectDto = {
  _id: string;
  title: string;
  category: string;
  shortDescription: string;
  fullReadme: string;
  deadline: Date | null;
  ownerId: string;
  status: string;
  skills: string[];
  images: Array<{
    _id: string;
    image_path: string;
    projectId: string;
  }>;
  positions: Array<{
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
    assignedUser: {
      id: string;
      first_name: string | null;
      last_name: string | null;
      photo_path: string | null;
      mail: string | null;
    } | null;
    isOpen: boolean;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  }>;
  createdAt: string;
  updatedAt: string;
};
