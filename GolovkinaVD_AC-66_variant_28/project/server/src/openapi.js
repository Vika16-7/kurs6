const auth = [{ bearerAuth: [] }];
const id = { name: 'id', in: 'path', required: true, schema: { type: 'integer' } };
const query = (name, type = 'string', extra = {}) => ({ name, in: 'query', schema: { type, ...extra } });
const paging = [query('q'), query('limit', 'integer', { minimum: 1, maximum: 100 }), query('offset', 'integer', { minimum: 0 })];
const jsonBody = (schema) => ({ required: true, content: { 'application/json': { schema } } });
const response = (description, schema = { type: 'object' }) => ({ description, content: { 'application/json': { schema } } });
const openapiSpecification = {
  openapi: '3.0.3',
  info: { title: 'Говорю красиво — REST API', version: '2.1.0', description: 'API сервиса изучения английских слов с карточками, интервальным повторением, тестами и статистикой.' },
  servers: [{ url: 'http://localhost:4000', description: 'Локальный сервер' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Credentials: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 8, maxLength: 100 } } },
      Card: { type: 'object', properties: { id: { type: 'integer' }, word: { type: 'string' }, translation: { type: 'string' }, example: { type: 'string', nullable: true }, status: { type: 'string' }, dueDate: { type: 'string', format: 'date-time', nullable: true }, deckId: { type: 'integer', nullable: true } } },
      CardInput: { type: 'object', required: ['word', 'translation'], properties: { word: { type: 'string', minLength: 1, maxLength: 100 }, translation: { type: 'string', minLength: 1, maxLength: 100 }, example: { type: 'string', maxLength: 500 }, status: { type: 'string', enum: ['new', 'learning', 'known'] }, deckId: { type: 'integer', nullable: true, description: 'Собственная колода пользователя' } } },
      DeckInput: { type: 'object', required: ['title'], properties: { title: { type: 'string', maxLength: 120 }, description: { type: 'string', maxLength: 500, nullable: true } } },
      ReviewInput: { type: 'object', required: ['cardId', 'grade'], properties: { cardId: { type: 'integer' }, grade: { type: 'integer', minimum: 0, maximum: 5 } } }
    }
  },
  paths: {
    '/health': { get: { tags: ['System'], summary: 'Проверка доступности', responses: { 200: response('Сервер работает') } } },
    '/metrics': { get: { tags: ['System'], summary: 'Метрики Prometheus', responses: { 200: { description: 'Метрики в формате Prometheus' } } } },
    '/api/auth/register': { post: { tags: ['Authentication'], summary: 'Регистрация', requestBody: jsonBody({ $ref: '#/components/schemas/Credentials' }), responses: { 201: response('Пользователь создан'), 409: response('Email уже используется'), 422: response('Ошибка валидации') } } },
    '/api/auth/login': { post: { tags: ['Authentication'], summary: 'Вход', requestBody: jsonBody({ $ref: '#/components/schemas/Credentials' }), responses: { 200: response('JWT и данные пользователя'), 401: response('Неверные данные') } } },
    '/api/users/me': { get: { tags: ['Users'], security: auth, summary: 'Профиль текущего пользователя', responses: { 200: response('Профиль') } } },
    '/api/dictionary': { get: { tags: ['Dictionary'], security: auth, summary: 'Общий словарь', parameters: paging, responses: { 200: response('Список слов') } } },
    '/api/userCards': { get: { tags: ['Cards'], security: auth, summary: 'Список личных карточек', parameters: [...paging, query('status', 'string', { enum: ['new', 'learning', 'known'] }), query('deckId', 'integer')], responses: { 200: response('Карточки пользователя'), 400: response('Некорректный фильтр') } }, post: { tags: ['Cards'], security: auth, summary: 'Создать карточку', requestBody: jsonBody({ $ref: '#/components/schemas/CardInput' }), responses: { 201: response('Созданная карточка'), 404: response('Колода не найдена'), 422: response('Ошибка валидации') } } },
    '/api/userCards/{id}': { get: { tags: ['Cards'], security: auth, summary: 'Получить карточку', parameters: [id], responses: { 200: response('Карточка') } }, patch: { tags: ['Cards'], security: auth, summary: 'Изменить карточку', parameters: [id], requestBody: jsonBody({ $ref: '#/components/schemas/CardInput' }), responses: { 200: response('Обновлённая карточка'), 404: response('Карточка или колода не найдена'), 422: response('Ошибка валидации') } }, delete: { tags: ['Cards'], security: auth, summary: 'Удалить карточку', parameters: [id], responses: { 204: { description: 'Удалено' } } } },
    '/api/userCards/from-dictionary/{dictionaryCardId}': { post: { tags: ['Cards'], security: auth, summary: 'Добавить слово общего словаря в личный', parameters: [{ ...id, name: 'dictionaryCardId' }], responses: { 201: response('Карточка добавлена') } } },
    '/api/decks': { get: { tags: ['Decks'], security: auth, summary: 'Список колод', responses: { 200: response('Колоды') } }, post: { tags: ['Decks'], security: auth, summary: 'Создать колоду', requestBody: jsonBody({ $ref: '#/components/schemas/DeckInput' }), responses: { 201: response('Колода создана') } } },
    '/api/decks/{id}': { get: { tags: ['Decks'], security: auth, summary: 'Колода и её карточки', parameters: [id], responses: { 200: response('Колода') } }, patch: { tags: ['Decks'], security: auth, summary: 'Изменить колоду', parameters: [id], requestBody: jsonBody({ $ref: '#/components/schemas/DeckInput' }), responses: { 200: response('Обновлённая колода') } }, delete: { tags: ['Decks'], security: auth, summary: 'Удалить колоду', parameters: [id], responses: { 204: { description: 'Удалено' } } } },
    '/api/reviews/due': { get: { tags: ['Reviews'], security: auth, summary: 'Карточки к повторению', responses: { 200: response('Очередь повторения') } } },
    '/api/reviews': { post: { tags: ['Reviews'], security: auth, summary: 'Оценить ответ и рассчитать следующий интервал', requestBody: jsonBody({ $ref: '#/components/schemas/ReviewInput' }), responses: { 201: response('Результат повторения') } } },
    '/api/reviews/history': { get: { tags: ['Reviews'], security: auth, summary: 'История повторений', responses: { 200: response('История') } } },
    '/api/tests': { get: { tags: ['Tests'], security: auth, summary: 'Доступные тесты', responses: { 200: response('Список тестов') } } },
    '/api/tests/{id}': { get: { tags: ['Tests'], security: auth, summary: 'Получить тест', parameters: [id], responses: { 200: response('Тест') } } },
    '/api/tests/{id}/submit': { post: { tags: ['Tests'], security: auth, summary: 'Отправить ответы', parameters: [id], requestBody: jsonBody({ type: 'object', properties: { answers: { type: 'object' } } }), responses: { 201: response('Результат теста') } } },
    '/api/stats': { get: { tags: ['Statistics'], security: auth, summary: 'Статистика пользователя', responses: { 200: response('Статистика') } } },
    '/api/admin/users': { get: { tags: ['Administration'], security: auth, summary: 'Список пользователей (ADMIN или SUPERADMIN)', responses: { 200: response('Пользователи'), 403: response('Недостаточно прав') } } },
    '/api/admin/users/{id}/status': { patch: { tags: ['Administration'], security: auth, summary: 'Изменить статус: ADMIN управляет USER, SUPERADMIN управляет USER и ADMIN; SUPERADMIN защищён', parameters: [id], requestBody: jsonBody({ type: 'object', properties: { status: { type: 'string', enum: ['ACTIVE', 'BLOCKED'] } } }), responses: { 200: response('Статус изменён') } } },
    '/api/admin/users/{id}/role': { patch: { tags: ['Administration'], security: auth, summary: 'Назначить или снять ADMIN (только SUPERADMIN)', parameters: [id], requestBody: jsonBody({ type: 'object', properties: { role: { type: 'string', enum: ['USER', 'ADMIN'] } } }), responses: { 200: response('Роль изменена') } } }
  }
};
export default openapiSpecification;
