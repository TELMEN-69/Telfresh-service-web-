import { AppDataSource } from '../../data-source';
import { TeamMember, PermissionRole } from '../entities/TeamMember';

export type TeamMemberCreatePayload = {
  businessId: string;
  name: string;
  email: string;
  phone?: string | null;
  role?: string;
  permissionRole?: PermissionRole;
  avatar?: string | null;
};

export type TeamMemberUpdatePayload = Partial<
  Pick<TeamMember, 'name' | 'email' | 'phone' | 'role' | 'permissionRole' | 'avatar'>
>;

export class TeamService {
  private getRepo() {
    return AppDataSource.getRepository(TeamMember);
  }

  async getTeamMembers(businessId: string): Promise<TeamMember[]> {
    const repo = this.getRepo();
    return repo.find({
      where: { businessId },
      order: { createdAt: 'DESC' },
    });
  }

  async createTeamMember(payload: TeamMemberCreatePayload): Promise<TeamMember> {
    const repo = this.getRepo();

    const member = repo.create({
      businessId: payload.businessId,
      name: payload.name,
      email: payload.email,
      phone: payload.phone ?? null,
      role: payload.role ?? 'employee',
      permissionRole: payload.permissionRole ?? 'employee',
      avatar: payload.avatar ?? null,
    });

    return repo.save(member);
  }

  async updateTeamMember(id: string, payload: TeamMemberUpdatePayload): Promise<TeamMember> {
    const repo = this.getRepo();

    const existing = await repo.findOne({ where: { id } });
    if (!existing) throw new Error('Team member not found');

    const next = repo.merge(existing, payload);

    return repo.save(next);
  }

  async deleteTeamMember(id: string): Promise<void> {
    const repo = this.getRepo();

    const existing = await repo.findOne({ where: { id } });
    if (!existing) throw new Error('Team member not found');

    await repo.remove(existing);
  }
}
