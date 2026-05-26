from django.contrib import admin
from .models import UserProfile, Like, Match, Chat, ChatMessage, CoinTransaction, CoinRequest, Report


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display  = ('nombre', 'user', 'carrera', 'semestre', 'facultad', 'edad', 'genero', 'coins')
    search_fields = ('nombre', 'user__email', 'carrera')
    list_filter   = ('facultad', 'genero', 'semestre')


@admin.register(Like)
class LikeAdmin(admin.ModelAdmin):
    list_display = ('from_user', 'to_user', 'created_at')


@admin.register(Match)
class MatchAdmin(admin.ModelAdmin):
    list_display = ('user1', 'user2', 'created_at')


@admin.register(Chat)
class ChatAdmin(admin.ModelAdmin):
    list_display  = ('id', 'user1', 'user2', 'origin', 'messages_count_user1', 'messages_count_user2', 'created_at')
    list_filter   = ('origin',)
    search_fields = ('user1__email', 'user2__email')


@admin.register(ChatMessage)
class ChatMessageAdmin(admin.ModelAdmin):
    list_display = ('chat', 'sender', 'text', 'timestamp', 'is_blocked')
    list_filter  = ('is_blocked',)


@admin.register(CoinRequest)
class CoinRequestAdmin(admin.ModelAdmin):
    list_display  = ('user', 'amount', 'status', 'reason', 'reviewed_by', 'created_at')
    list_filter   = ('status',)
    search_fields = ('user__email',)


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display  = ('reporter', 'reported', 'reason', 'created_at')
    list_filter   = ('reason',)
    search_fields = ('reporter__email', 'reported__email')


@admin.register(CoinTransaction)
class CoinTransactionAdmin(admin.ModelAdmin):
    list_display = ('user', 'amount', 'reason', 'chat', 'created_at')
    list_filter  = ('reason',)
