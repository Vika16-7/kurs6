import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { logout } from '../features/auth/authSlice';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.token;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    headers.set('Content-Type', 'application/json');
    return headers;
  }
});

const baseQuery = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);
  if (result.error?.status === 401) api.dispatch(logout());
  return result;
};

// Пустые фильтры не попадают в строку запроса.
const cleanParams = (params) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value != null));

export const api = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Profile', 'Cards', 'Dictionary', 'Decks', 'Reviews', 'Tests', 'Stats', 'Admin'],
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      async onQueryStarted(_arg, { queryFulfilled, dispatch }) {
        try {
          const { data } = await queryFulfilled;
          dispatch({ type: 'auth/setCredentials', payload: data });
        } catch { /* ошибка отображается компонентом */ }
      }
    }),
    register: builder.mutation({
      query: (body) => ({ url: '/auth/register', method: 'POST', body })
    }),
    getProfile: builder.query({ query: () => '/users/me', providesTags: ['Profile'] }),
    getDictionary: builder.query({
      query: (params) => ({ url: '/dictionary', params: cleanParams(params) }),
      providesTags: ['Dictionary']
    }),
    addDictionaryCard: builder.mutation({
      query: (dictionaryCardId) => ({ url: `/userCards/from-dictionary/${dictionaryCardId}`, method: 'POST' }),
      invalidatesTags: ['Cards', 'Dictionary', 'Decks', 'Reviews', 'Stats']
    }),
    getCards: builder.query({
      query: (params) => ({ url: '/userCards', params: cleanParams(params) }),
      providesTags: ['Cards']
    }),
    getCard: builder.query({ query: (id) => `/userCards/${id}`, providesTags: ['Cards'] }),
    createCard: builder.mutation({
      query: (body) => ({ url: '/userCards', method: 'POST', body }),
      invalidatesTags: ['Cards', 'Dictionary', 'Decks', 'Reviews', 'Stats']
    }),
    updateCard: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/userCards/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Cards', 'Dictionary', 'Decks', 'Reviews', 'Stats']
    }),
    deleteCard: builder.mutation({
      query: (id) => ({ url: `/userCards/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Cards', 'Dictionary', 'Decks', 'Reviews', 'Stats']
    }),
    getDecks: builder.query({ query: () => '/decks', providesTags: ['Decks'] }),
    createDeck: builder.mutation({ query: (body) => ({ url: '/decks', method: 'POST', body }), invalidatesTags: ['Decks'] }),
    getDeck: builder.query({ query: (id) => `/decks/${id}`, providesTags: ['Decks'] }),
    updateDeck: builder.mutation({ query: ({ id, ...body }) => ({ url: `/decks/${id}`, method: 'PATCH', body }), invalidatesTags: ['Decks', 'Cards'] }),
    deleteDeck: builder.mutation({ query: (id) => ({ url: `/decks/${id}`, method: 'DELETE' }), invalidatesTags: ['Decks', 'Cards'] }),
    getDueCards: builder.query({ query: () => '/reviews/due', providesTags: ['Reviews'] }),
    submitReview: builder.mutation({ query: (body) => ({ url: '/reviews', method: 'POST', body }), invalidatesTags: ['Reviews', 'Cards', 'Stats'] }),
    getTests: builder.query({ query: () => '/tests', providesTags: ['Tests'] }),
    getTest: builder.query({ query: (id) => `/tests/${id}` }),
    submitTest: builder.mutation({ query: ({ id, answers }) => ({ url: `/tests/${id}/submit`, method: 'POST', body: { answers } }), invalidatesTags: ['Stats'] }),
    getStats: builder.query({ query: () => '/stats', providesTags: ['Stats'] }),
    getAdminUsers: builder.query({ query: () => '/admin/users', providesTags: ['Admin'] }),
    updateAdminUser: builder.mutation({ query: ({ id, ...body }) => ({ url: `/admin/users/${id}/status`, method: 'PATCH', body }), invalidatesTags: ['Admin'] }),
    updateAdminRole: builder.mutation({ query: ({ id, role }) => ({ url: `/admin/users/${id}/role`, method: 'PATCH', body: { role } }), invalidatesTags: ['Admin'] })
  })
});

export const {
  useLoginMutation, useRegisterMutation, useGetCardsQuery, useGetCardQuery, useGetDictionaryQuery, useAddDictionaryCardMutation,
  useCreateCardMutation, useUpdateCardMutation, useDeleteCardMutation,
  useGetProfileQuery, useGetDecksQuery, useGetDeckQuery, useCreateDeckMutation, useUpdateDeckMutation, useDeleteDeckMutation, useGetDueCardsQuery, useSubmitReviewMutation,
  useGetTestsQuery, useGetTestQuery, useSubmitTestMutation, useGetStatsQuery, useGetAdminUsersQuery, useUpdateAdminUserMutation, useUpdateAdminRoleMutation
} = api;
