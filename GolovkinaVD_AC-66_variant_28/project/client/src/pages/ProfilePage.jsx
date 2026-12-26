import { Link } from 'react-router-dom';
import { useGetProfileQuery, useGetStatsQuery } from '../api/api';

const ROLES = { USER: 'Пользователь', ADMIN: 'Администратор', SUPERADMIN: 'Главный администратор' };
const formatDate = (value) => new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value));

export function ProfilePage() {
  const { data: profile, isLoading, isError, refetch } = useGetProfileQuery();
  const { data: stats } = useGetStatsQuery();
  if (isLoading) return <p className="state" role="status">Загружаем профиль…</p>;
  if (isError || !profile) return <div className="state error">Не удалось загрузить профиль. <button onClick={refetch}>Повторить</button></div>;

  return <section className="detail-panel">
    <p className="eyebrow">УЧЁТНАЯ ЗАПИСЬ</p><h1 className="profile-title">Профиль</h1>
    <dl className="profile">
      <dt>Email</dt><dd>{profile.email}</dd>
      <dt>Роль</dt><dd>{ROLES[profile.role] ?? profile.role}</dd>
      <dt>Статус</dt><dd>{profile.status === 'ACTIVE' ? 'Активна' : 'Заблокирована'}</dd>
      <dt>Дата регистрации</dt><dd>{formatDate(profile.createdAt)}</dd>
      {stats && <><dt>Карточек в словаре</dt><dd>{stats.cardsTotal}</dd><dt>Выполнено повторений</dt><dd>{stats.reviewsTotal}</dd></>}
    </dl>
    <Link className="button primary" to="/stats">Подробная статистика</Link>
  </section>;
}
