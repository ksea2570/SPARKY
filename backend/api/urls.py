from django.urls import path
from . import views

urlpatterns = [
    # Auth
    path('register/', views.RegisterView.as_view(), name='register'),
    path('login/',          views.login_view,    name='login'),
    path('reset-password/', views.reset_password, name='reset-password'),

    # Profile
    path('profile/',      views.profile_view, name='profile'),
    path('upload-photo/', views.upload_photo, name='upload-photo'),

    # Feed
    path('users/', views.users_feed, name='users-feed'),

    # Likes
    path('like/<int:user_id>/',    views.like_user,    name='like-user'),
    path('report/<int:user_id>/', views.report_user,  name='report-user'),
    path('dislike/<int:user_id>/', views.dislike_user, name='dislike-user'),

    # Matches (legacy, se mantiene para compatibilidad)
    path('matches/', views.my_matches, name='my-matches'),

    # Monedas
    path('stats/',             views.app_stats,     name='app-stats'),
    path('users/me/coins/',         views.my_coins,              name='my-coins'),
    path('users/me/request-coins/', views.request_coins,          name='request-coins'),

    # Admin
    path('admin/coin-requests/',              views.admin_coin_requests,  name='admin-coin-requests'),
    path('admin/coin-requests/<int:request_id>/review/', views.admin_review_request, name='admin-review-request'),
    path('admin/give-coins/',                 views.admin_give_coins,     name='admin-give-coins'),
    path('admin/users/',                      views.admin_users_list,     name='admin-users'),

    # Chats — 'direct/' debe ir ANTES de '<int:chat_id>/' para evitar colisión
    path('chats/',                        views.chats_list,        name='chats-list'),
    path('chats/direct/<int:user_id>/',   views.start_direct_chat, name='start-direct-chat'),
    path('chats/<int:chat_id>/messages/', views.chat_messages_view, name='chat-messages'),
    path('chats/<int:chat_id>/limits/',   views.chat_limits,       name='chat-limits'),
]
