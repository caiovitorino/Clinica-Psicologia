import { ApiError } from '../errors';
import {
  PERFIS,
  type Perfil,
  type ProfileRecord,
  type ProfileRepository,
  type ProfileView,
} from '../types';

export interface ProfileService {
  list(): Promise<ProfileView[]>;
}

function isPerfil(value: string): value is Perfil {
  return (PERFIS as readonly string[]).includes(value);
}

export function createProfileService(deps: { profiles: ProfileRepository }): ProfileService {
  return {
    async list() {
      const registros: ProfileRecord[] = await deps.profiles.list();

      return [...registros]
        .sort((a, b) => a.id - b.id)
        .map((registro) => {
          if (!isPerfil(registro.nome)) {
            throw new ApiError(
              500,
              'INTERNAL_ERROR',
              `Perfil desconhecido no catálogo: ${registro.nome}`
            );
          }

          return {
            id: registro.id,
            nome: registro.nome,
            descricao: registro.descricao,
          };
        });
    },
  };
}
