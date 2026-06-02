import {Injectable} from '@angular/core';
import {
  PositionCreateData,
  PositionType,
  PositionUpdateData,
  ProjectCreateData,
  ProjectType,
} from '@core/types/types.constans';
import {cleanObject} from '@shared/utils/utils';
import {catchError, firstValueFrom} from 'rxjs';
import {HttpClient} from '@angular/common/http';
import {ProfileService} from './profile.service';

@Injectable({
  providedIn: 'root',
})
export class ProjectsService {
  constructor(private http: HttpClient, private profileService: ProfileService) {
  }

  async getProject(id: string | null): Promise<{ project: ProjectType }> {
    return firstValueFrom(this.http.get<{ project: ProjectType }>(`/api/projects/${id}/`));
  }

  async getMyProjects(limit?: number): Promise<{ items: ProjectType[] }> {
    return firstValueFrom(
      this.http.get<{ projects: { items: ProjectType[] } }>('/api/users/me/projects', {params: limit ? {limit} : {}})
    ).then((res) => res.projects);
  }

  async getProjectsByUserId(userId: string, limit: number): Promise<{ items: ProjectType[] }> {
    if (userId === 'me') {
      return await this.getMyProjects(limit);
    }
    return firstValueFrom(
      this.http
        .get<{ items: ProjectType[] }>(`/api/projects`, {
          params: {ownerId: userId, limit},
        })
    );
  }

  async getProjects(search: {
    value: string;
    filters: { [key: string]: any };
  }): Promise<ProjectType[]> {
    const data = cleanObject({
      search: search.value,
      ...search.filters,
    });
    const res = await firstValueFrom(
      this.http.get<{ items: ProjectType[] }>('/api/projects', {params: data})
    );
    return res.items;
  }

  async checkProjectIdAvailability(arg: string) {
    return await firstValueFrom(
      this.http.get<{ isAvailable: boolean }>(`/api/projects/${arg}/check`).pipe(
        catchError(() => {
          return [{isAvailable: false}];
        })
      )
    ).then((res) => res.isAvailable);
  }

  async createProject(data: ProjectCreateData): Promise<{project: ProjectType}> {
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('shortDescription', data.shortDescription);
    formData.append('categoryId', data.categoryId);
    if (data.fullReadme) {
      formData.append('fullReadme', data.fullReadme);
    }
    if (data.deadline) {
      formData.append('deadline', data.deadline);
    }

    data.skills.forEach((skill) => formData.append('skills', skill));
    data.images.forEach((image) => formData.append('image', image));

    return firstValueFrom(this.http.post<{project: ProjectType}>('/api/projects/', formData));
  }

  async updateProject(
    id: string,
    data: Partial<{
      title: string;
      categoryId: string;
      shortDescription: string;
      fullReadme: string;
      deadline: string;
      status: string;
      skills: string[];
    }>
  ): Promise<{ project: ProjectType }> {
    return firstValueFrom(
      this.http.patch<{ project: ProjectType }>(`/api/projects/${id}`, data)
    );
  }

  async getProjectPositions(projectId: string): Promise<PositionType[]> {
    return firstValueFrom(
      this.http.get<{ positions: PositionType[] }>(`/api/projects/${projectId}/positions`)
    ).then((res) => res.positions);
  }

  async createProjectPosition(
    projectId: string,
    data: PositionCreateData
  ): Promise<PositionType> {
    return firstValueFrom(
      this.http.post<{ position: PositionType }>(`/api/projects/${projectId}/positions`, data)
    ).then((res) => res.position);
  }

  async updateProjectPosition(
    projectId: string,
    positionId: string,
    data: PositionUpdateData
  ): Promise<PositionType> {
    return firstValueFrom(
      this.http.patch<{ position: PositionType }>(
        `/api/projects/${projectId}/positions/${positionId}`,
        data
      )
    ).then((res) => res.position);
  }

  async deleteProjectPosition(projectId: string, positionId: string): Promise<void> {
    await firstValueFrom(this.http.delete(`/api/projects/${projectId}/positions/${positionId}`));
  }

  async applyToProjectPosition(projectId: string, positionId: string): Promise<PositionType> {
    return firstValueFrom(
      this.http.post<{ position: PositionType }>(
        `/api/projects/${projectId}/positions/${positionId}/apply`,
        {}
      )
    ).then((res) => res.position);
  }
}
