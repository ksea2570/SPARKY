from django.contrib.auth.models import User
from rest_framework import serializers
from .models import UserProfile, Match, Chat, ChatMessage, CoinTransaction, MESSAGE_LIMIT


def nombre_from_email(email):
    local = email.split('@')[0]
    return ' '.join(w.capitalize() for w in local.split('.'))


# ── Auth ──────────────────────────────────────────────────────────────────────

class RegisterSerializer(serializers.ModelSerializer):
    edad     = serializers.IntegerField(write_only=True, required=False)
    carrera  = serializers.CharField(write_only=True, required=False, allow_blank=True)
    facultad = serializers.CharField(write_only=True, required=False, allow_blank=True)
    semestre = serializers.IntegerField(write_only=True, required=False)
    genero   = serializers.CharField(write_only=True, required=False, allow_blank=True)
    bio      = serializers.CharField(write_only=True, required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model  = User
        fields = ['email', 'password', 'edad', 'carrera', 'facultad', 'semestre', 'genero', 'bio']

    def validate_email(self, value):
        value = value.lower().strip()
        if not value.endswith('@ecci.edu.co'):
            raise serializers.ValidationError('Solo se permiten correos @ecci.edu.co')
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('Este correo ya está registrado')
        return value

    def create(self, validated_data):
        profile_fields = {k: validated_data.pop(k, '') for k in
                         ['edad', 'carrera', 'facultad', 'semestre', 'genero', 'bio']}
        email    = validated_data['email']
        password = validated_data['password']
        nombre   = nombre_from_email(email)
        user = User.objects.create_user(username=email, email=email, password=password)
        UserProfile.objects.create(
            user=user,
            nombre=nombre,
            coins=20,
            **{k: v for k, v in profile_fields.items() if v != ''}
        )
        CoinTransaction.objects.create(user=user, amount=20, reason='welcome_bonus')
        return user


# ── Profile ───────────────────────────────────────────────────────────────────

class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model  = UserProfile
        fields = ['nombre', 'edad', 'carrera', 'facultad', 'semestre', 'genero', 'bio']


class UserSerializer(serializers.ModelSerializer):
    profile  = UserProfileSerializer(read_only=True)
    foto_url = serializers.SerializerMethodField()
    coins    = serializers.SerializerMethodField()

    class Meta:
        model  = User
        fields = ['id', 'email', 'profile', 'foto_url', 'coins', 'is_staff']

    def get_foto_url(self, obj):
        request = self.context.get('request')
        try:
            if obj.profile.foto:
                url = obj.profile.foto.url
                return request.build_absolute_uri(url) if request else url
        except UserProfile.DoesNotExist:
            pass
        return None

    def get_coins(self, obj):
        try:
            return obj.profile.coins
        except UserProfile.DoesNotExist:
            return 0


# ── Swipe cards ───────────────────────────────────────────────────────────────

class SwipeUserSerializer(serializers.ModelSerializer):
    nombre   = serializers.CharField(source='profile.nombre')
    edad     = serializers.IntegerField(source='profile.edad')
    carrera  = serializers.CharField(source='profile.carrera')
    facultad = serializers.CharField(source='profile.facultad')
    semestre = serializers.IntegerField(source='profile.semestre')
    genero   = serializers.CharField(source='profile.genero')
    bio      = serializers.CharField(source='profile.bio')
    foto_url = serializers.SerializerMethodField()

    class Meta:
        model  = User
        fields = ['id', 'nombre', 'edad', 'carrera', 'facultad', 'semestre', 'genero', 'bio', 'foto_url']

    def get_foto_url(self, obj):
        request = self.context.get('request')
        try:
            if obj.profile.foto:
                url = obj.profile.foto.url
                return request.build_absolute_uri(url) if request else url
        except UserProfile.DoesNotExist:
            pass
        return None


# ── Match ─────────────────────────────────────────────────────────────────────

class MatchSerializer(serializers.ModelSerializer):
    other_user = serializers.SerializerMethodField()

    class Meta:
        model  = Match
        fields = ['id', 'other_user', 'created_at']
        read_only_fields = ['created_at']

    def get_other_user(self, obj):
        request = self.context.get('request')
        other   = obj.other_user(request.user)
        return SwipeUserSerializer(other, context=self.context).data


# ── Chat ──────────────────────────────────────────────────────────────────────

class ChatSerializer(serializers.ModelSerializer):
    other_user      = serializers.SerializerMethodField()
    origin_label    = serializers.SerializerMethodField()
    unread_count    = serializers.SerializerMethodField()
    is_closed       = serializers.SerializerMethodField()
    my_remaining    = serializers.SerializerMethodField()
    their_exhausted = serializers.SerializerMethodField()

    class Meta:
        model  = Chat
        fields = [
            'id', 'other_user', 'origin', 'origin_label',
            'last_message_preview', 'last_message_at',
            'unread_count', 'is_closed', 'my_remaining', 'their_exhausted',
            'created_at',
        ]

    def get_other_user(self, obj):
        request = self.context.get('request')
        other   = obj.other_user(request.user)
        return SwipeUserSerializer(other, context=self.context).data

    def get_origin_label(self, obj):
        return '🔥 Match mutuo' if obj.origin == 'mutual_match' else '💬 Mensaje directo'

    def get_unread_count(self, obj):
        request   = self.context.get('request')
        me        = request.user
        last_seen = obj.last_seen_user1 if obj.user1 == me else obj.last_seen_user2
        qs = obj.messages.exclude(sender=me)
        if last_seen:
            qs = qs.filter(timestamp__gt=last_seen)
        return qs.count()

    def get_is_closed(self, obj):
        return (obj.messages_count_user1 >= MESSAGE_LIMIT and
                obj.messages_count_user2 >= MESSAGE_LIMIT)

    def get_my_remaining(self, obj):
        request = self.context.get('request')
        return max(0, MESSAGE_LIMIT - obj.my_count(request.user))

    def get_their_exhausted(self, obj):
        request = self.context.get('request')
        return obj.their_count(request.user) >= MESSAGE_LIMIT


# ── ChatMessage ───────────────────────────────────────────────────────────────

class ChatMessageSerializer(serializers.ModelSerializer):
    sender_id = serializers.IntegerField(source='sender.id', read_only=True)

    class Meta:
        model  = ChatMessage
        fields = ['id', 'sender_id', 'text', 'timestamp']
        read_only_fields = ['timestamp', 'sender_id']
