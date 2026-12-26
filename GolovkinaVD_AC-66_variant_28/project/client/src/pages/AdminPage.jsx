import { useSelector } from 'react-redux';
import {
  useGetAdminUsersQuery,
  useUpdateAdminRoleMutation,
  useUpdateAdminUserMutation
} from '../api/api';

export function AdminPage() {
  const currentUser = useSelector((state) => state.auth.user);
  const isSuperAdmin = currentUser?.role === 'SUPERADMIN';
  const { data = [], isLoading, error } = useGetAdminUsersQuery();
  const [updateStatus, statusState] = useUpdateAdminUserMutation();
  const [updateRole, roleState] = useUpdateAdminRoleMutation();

  if (isLoading) return <p>Загрузка пользователей…</p>;
  if (error) return <p>Доступ запрещён. Нужна роль администратора.</p>;

  return <section>
    <h1>Администрирование пользователей</h1>
    <p>{isSuperAdmin
      ? 'Главный администратор: можно управлять статусами пользователей и назначать администраторов.'
      : 'Администратор: можно блокировать и разблокировать обычных пользователей.'}</p>
    {(statusState.error || roleState.error) && <p role="alert" className="error">{statusState.error?.data?.error || roleState.error?.data?.error || 'Не удалось выполнить действие.'}</p>}
    <div className="panel">
      {data.map((user) => {
        const isSelf = user.id === currentUser?.id;
        const isOwner = user.role === 'SUPERADMIN';
        const canChangeStatus = !isSelf && !isOwner && (isSuperAdmin || user.role === 'USER');
        const canChangeRole = isSuperAdmin && !isSelf && !isOwner;
        return <div className="admin-row" key={user.id}>
          <span>
            <b>{user.email}</b>
            <small>{user.role} · {user.status} · карточек: {user._count.cards}</small>
            {isOwner && <small>♛ Главный администратор — защищённая учётная запись</small>}
            {isSelf && <small>Текущая учётная запись</small>}
          </span>
          <span className="admin-actions">
            {canChangeRole && <button disabled={roleState.isLoading} onClick={() => updateRole({ id: user.id, role: user.role === 'ADMIN' ? 'USER' : 'ADMIN' })}>
              {user.role === 'ADMIN' ? 'Снять ADMIN' : 'Назначить ADMIN'}
            </button>}
            {canChangeStatus && <button disabled={statusState.isLoading} onClick={() => updateStatus({ id: user.id, status: user.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE' })}>
              {user.status === 'ACTIVE' ? 'Заблокировать' : 'Разблокировать'}
            </button>}
            {!canChangeStatus && !canChangeRole && !isOwner && !isSelf && <small>Нет доступных действий</small>}
          </span>
        </div>;
      })}
    </div>
  </section>;
}
