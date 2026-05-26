import re

from django.contrib.auth.models import User
from django.db.models import F, Q
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .models import UserProfile, Like, Match, Chat, ChatMessage, CoinTransaction, CoinRequest, Report, MESSAGE_LIMIT
from .serializers import (
    RegisterSerializer, UserSerializer, UserProfileSerializer,
    SwipeUserSerializer, MatchSerializer, ChatSerializer, ChatMessageSerializer,
)

PHONE_PATTERN = re.compile(
    r'(\+?57[\s\-.]?)?(3\d{2})[\s\-.]?\d{3}[\s\-.]?\d{4}'
    r'|\bwa\.me\b|\bwsp\b'
    r'|\b\d{7,11}\b',
    re.IGNORECASE,
)
LINK_PATTERN = re.compile(
    r'https?://|www\.|bit\.ly|\.com\b|\.co\b|\.net\b|\.org\b',
    re.IGNORECASE,
)


# ─────────────────────────────────────────────────────────────────────────────
# Auth
# ─────────────────────────────────────────────────────────────────────────────

class RegisterView(generics.CreateAPIView):
    queryset           = User.objects.all()
    serializer_class   = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user    = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response({
            'refresh': str(refresh),
            'access':  str(refresh.access_token),
            'user':    UserSerializer(user, context={'request': request}).data,
        }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def reset_password(request):
    """POST /api/reset-password/ — Restablece contraseña con solo el correo (sin email token)."""
    email        = (request.data.get('email') or '').lower().strip()
    new_password = (request.data.get('new_password') or '').strip()

    if not email.endswith('@ecci.edu.co'):
        return Response({'detail': 'Solo se permiten correos @ecci.edu.co.'}, status=400)

    if len(new_password) < 6:
        return Response({'detail': 'La contraseña debe tener al menos 6 caracteres.'}, status=400)

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({'detail': 'No existe ninguna cuenta con ese correo.'}, status=404)

    user.set_password(new_password)
    user.save()
    return Response({'detail': 'Contraseña actualizada correctamente.'})


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def login_view(request):
    from django.contrib.auth import authenticate
    email    = request.data.get('email', '').lower().strip()
    password = request.data.get('password', '')
    user = authenticate(request, username=email, password=password)
    if user is None:
        return Response({'detail': 'Correo o contraseña incorrectos.'},
                        status=status.HTTP_401_UNAUTHORIZED)
    refresh = RefreshToken.for_user(user)
    return Response({
        'refresh': str(refresh),
        'access':  str(refresh.access_token),
        'user':    UserSerializer(user, context={'request': request}).data,
    })


# ─────────────────────────────────────────────────────────────────────────────
# Profile
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['GET', 'PATCH'])
@permission_classes([permissions.IsAuthenticated])
def profile_view(request):
    profile, _ = UserProfile.objects.get_or_create(
        user=request.user,
        defaults={'nombre': request.user.email.split('@')[0]},
    )
    if request.method == 'GET':
        return Response(UserSerializer(request.user, context={'request': request}).data)
    serializer = UserProfileSerializer(profile, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(UserSerializer(request.user, context={'request': request}).data)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def upload_photo(request):
    if 'foto' not in request.FILES:
        return Response({'detail': 'No se envió ninguna foto.'}, status=status.HTTP_400_BAD_REQUEST)
    profile, _ = UserProfile.objects.get_or_create(
        user=request.user,
        defaults={'nombre': request.user.email.split('@')[0]},
    )
    profile.foto = request.FILES['foto']
    profile.save()
    return Response({'foto_url': request.build_absolute_uri(profile.foto.url)})


# ─────────────────────────────────────────────────────────────────────────────
# Swipe feed
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def users_feed(request):
    me = request.user
    already_liked = Like.objects.filter(from_user=me).values_list('to_user_id', flat=True)
    qs = User.objects.exclude(id=me.id) \
                     .exclude(id__in=already_liked) \
                     .select_related('profile') \
                     .filter(profile__isnull=False)

    # Filtros opcionales por query params
    facultad = request.query_params.get('facultad', '').strip()
    genero   = request.query_params.get('genero', '').strip()
    semestre = request.query_params.get('semestre', '').strip()
    carrera  = request.query_params.get('carrera', '').strip()

    if facultad:
        qs = qs.filter(profile__facultad=facultad)
    if genero:
        qs = qs.filter(profile__genero=genero)
    if semestre:
        qs = qs.filter(profile__semestre=semestre)
    if carrera:
        qs = qs.filter(profile__carrera__icontains=carrera)

    return Response(SwipeUserSerializer(qs, many=True, context={'request': request}).data)


# ─────────────────────────────────────────────────────────────────────────────
# Likes & Matches
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def like_user(request, user_id):
    me = request.user
    try:
        target = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'detail': 'Usuario no encontrado.'}, status=status.HTTP_404_NOT_FOUND)

    if target == me:
        return Response({'detail': 'No puedes darte like a ti mismo.'}, status=status.HTTP_400_BAD_REQUEST)

    Like.objects.get_or_create(from_user=me, to_user=target)

    mutual = Like.objects.filter(from_user=target, to_user=me).exists()
    match  = None
    chat   = None
    if mutual:
        u1, u2 = (me, target) if me.id < target.id else (target, me)
        match, match_created = Match.objects.get_or_create(user1=u1, user2=u2)
        if match_created:
            chat, _ = Chat.objects.get_or_create(
                user1=u1, user2=u2,
                defaults={'origin': 'mutual_match', 'match': match},
            )

    return Response({
        'match':    MatchSerializer(match, context={'request': request}).data if match else None,
        'chat_id':  chat.id if chat else None,
        'is_match': mutual,
    }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def dislike_user(request, user_id):
    return Response({'detail': 'Pasado.'}, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def report_user(request, user_id):
    """POST /api/report/<user_id>/ — Reporta un perfil."""
    try:
        target = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'detail': 'Usuario no encontrado.'}, status=404)
    if target == request.user:
        return Response({'detail': 'No puedes reportarte a ti mismo.'}, status=400)
    reason = request.data.get('reason', 'other')
    detail = request.data.get('detail', '')
    Report.objects.update_or_create(
        reporter=request.user, reported=target,
        defaults={'reason': reason, 'detail': detail}
    )
    return Response({'detail': 'Reporte enviado. Gracias por ayudar a mantener la comunidad segura.'})


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def my_matches(request):
    me = request.user
    matches = Match.objects.filter(Q(user1=me) | Q(user2=me)).select_related(
        'user1__profile', 'user2__profile'
    )
    return Response(MatchSerializer(matches, many=True, context={'request': request}).data)


# ─────────────────────────────────────────────────────────────────────────────
# Coins
# ─────────────────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def request_coins(request):
    """POST /api/users/me/request-coins/ — El usuario solicita monedas (queda pendiente)."""
    VALID = [10, 50, 100]
    amount = int(request.data.get('amount', 0))
    reason = (request.data.get('reason') or '').strip()
    if amount not in VALID:
        return Response({'detail': 'Cantidad inválida. Opciones: 10, 50, 100.'}, status=400)
    # Solo una solicitud pendiente a la vez
    if CoinRequest.objects.filter(user=request.user, status='pending').exists():
        return Response({'detail': 'Ya tienes una solicitud pendiente. Espera a que sea revisada.'}, status=400)
    req = CoinRequest.objects.create(user=request.user, amount=amount, reason=reason)
    return Response({'detail': 'Solicitud enviada. Un administrador la revisará pronto.', 'id': req.id})


# ── Admin — gestión de solicitudes de monedas ─────────────────────────────────

def _require_admin(request):
    if not request.user.is_staff:
        return Response({'detail': 'Acceso denegado. Solo administradores.'}, status=403)
    return None


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def admin_coin_requests(request):
    """GET /api/admin/coin-requests/ — Lista todas las solicitudes (admin)."""
    err = _require_admin(request)
    if err: return err
    status_filter = request.query_params.get('status', 'pending')
    qs = CoinRequest.objects.select_related('user__profile', 'reviewed_by').order_by('-created_at')
    if status_filter != 'all':
        qs = qs.filter(status=status_filter)
    data = [
        {
            'id':          r.id,
            'user_id':     r.user.id,
            'user_email':  r.user.email,
            'user_nombre': getattr(r.user, 'profile', None) and r.user.profile.nombre or r.user.email,
            'user_coins':  getattr(r.user, 'profile', None) and r.user.profile.coins or 0,
            'amount':      r.amount,
            'reason':      r.reason,
            'status':      r.status,
            'created_at':  r.created_at,
            'reviewed_at': r.reviewed_at,
        }
        for r in qs
    ]
    return Response(data)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def admin_review_request(request, request_id):
    """POST /api/admin/coin-requests/<id>/review/ — Aprueba o rechaza (admin)."""
    err = _require_admin(request)
    if err: return err
    try:
        coin_req = CoinRequest.objects.select_related('user__profile').get(id=request_id)
    except CoinRequest.DoesNotExist:
        return Response({'detail': 'Solicitud no encontrada.'}, status=404)
    if coin_req.status != 'pending':
        return Response({'detail': 'Esta solicitud ya fue revisada.'}, status=400)

    action = request.data.get('action')  # 'approve' o 'reject'
    if action not in ('approve', 'reject'):
        return Response({'detail': "action debe ser 'approve' o 'reject'."}, status=400)

    coin_req.status      = 'approved' if action == 'approve' else 'rejected'
    coin_req.reviewed_by = request.user
    coin_req.reviewed_at = timezone.now()
    coin_req.save()

    if action == 'approve':
        profile = coin_req.user.profile
        profile.coins += coin_req.amount
        profile.save(update_fields=['coins'])
        CoinTransaction.objects.create(
            user=coin_req.user, amount=coin_req.amount, reason='recharge'
        )

    return Response({
        'detail': f'Solicitud {"aprobada" if action == "approve" else "rechazada"}.',
        'new_coins': coin_req.user.profile.coins if action == 'approve' else None,
    })


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def admin_give_coins(request):
    """POST /api/admin/give-coins/ — Da monedas directamente a un usuario (admin)."""
    err = _require_admin(request)
    if err: return err
    user_id = request.data.get('user_id')
    amount  = int(request.data.get('amount', 0))
    if amount <= 0:
        return Response({'detail': 'El monto debe ser mayor a 0.'}, status=400)
    try:
        target = User.objects.get(id=user_id)
        profile = target.profile
    except (User.DoesNotExist, UserProfile.DoesNotExist):
        return Response({'detail': 'Usuario no encontrado.'}, status=404)
    profile.coins += amount
    profile.save(update_fields=['coins'])
    CoinTransaction.objects.create(user=target, amount=amount, reason='recharge')
    return Response({'detail': f'+{amount} monedas a {target.email}. Nuevo saldo: {profile.coins}', 'new_coins': profile.coins})


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def admin_users_list(request):
    """GET /api/admin/users/ — Lista todos los usuarios con saldo (admin)."""
    err = _require_admin(request)
    if err: return err
    qs = User.objects.select_related('profile').filter(profile__isnull=False).order_by('-date_joined')
    data = [
        {
            'id':     u.id,
            'email':  u.email,
            'nombre': u.profile.nombre,
            'coins':  u.profile.coins,
            'is_staff': u.is_staff,
            'date_joined': u.date_joined,
        }
        for u in qs
    ]
    return Response(data)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def recharge_coins(request):
    """POST /api/users/me/recharge/ — Agrega monedas (demo, sin pasarela de pago)."""
    PACKAGES = {10: 10, 50: 50, 100: 100}
    amount = int(request.data.get('amount', 0))
    if amount not in PACKAGES:
        return Response({'detail': 'Paquete inválido. Opciones: 10, 50, 100.'}, status=400)
    try:
        profile = request.user.profile
    except UserProfile.DoesNotExist:
        return Response({'detail': 'Perfil no encontrado.'}, status=404)
    profile.coins += amount
    profile.save(update_fields=['coins'])
    CoinTransaction.objects.create(user=request.user, amount=amount, reason='recharge')
    return Response({'coins': profile.coins, 'added': amount})

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def my_coins(request):
    try:
        coins = request.user.profile.coins
    except UserProfile.DoesNotExist:
        coins = 0
    return Response({'coins': coins})


# ─────────────────────────────────────────────────────────────────────────────
# Chats
# ─────────────────────────────────────────────────────────────────────────────

def _get_chat_or_403(request, chat_id):
    try:
        chat = Chat.objects.get(id=chat_id)
    except Chat.DoesNotExist:
        return None, Response({'detail': 'Chat no encontrado.'}, status=status.HTTP_404_NOT_FOUND)
    if not chat.involves(request.user):
        return None, Response({'detail': 'No autorizado.'}, status=status.HTTP_403_FORBIDDEN)
    return chat, None


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def app_stats(request):
    """GET /api/stats/ — Estadísticas generales de la app."""
    from django.db.models import Sum
    return Response({
        'usuarios':         User.objects.count(),
        'perfiles':         UserProfile.objects.count(),
        'likes':            Like.objects.count(),
        'matches':          Match.objects.count(),
        'chats':            Chat.objects.count(),
        'mensajes':         ChatMessage.objects.count(),
        'monedas_total':    UserProfile.objects.aggregate(t=Sum('coins'))['t'] or 0,
        'reportes':         Report.objects.count(),
    })


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def chats_list(request):
    me = request.user
    chats = Chat.objects.filter(
        Q(user1=me) | Q(user2=me)
    ).select_related(
        'user1__profile', 'user2__profile'
    ).order_by(F('last_message_at').desc(nulls_last=True), '-created_at')
    return Response(ChatSerializer(chats, many=True, context={'request': request}).data)


@api_view(['GET', 'POST'])
@permission_classes([permissions.IsAuthenticated])
def chat_messages_view(request, chat_id):
    chat, err = _get_chat_or_403(request, chat_id)
    if err:
        return err

    if request.method == 'GET':
        now = timezone.now()
        if chat.user1 == request.user:
            chat.last_seen_user1 = now
            chat.save(update_fields=['last_seen_user1'])
        else:
            chat.last_seen_user2 = now
            chat.save(update_fields=['last_seen_user2'])

        msgs = chat.messages.select_related('sender').all()
        return Response({
            'messages':   ChatMessageSerializer(msgs, many=True).data,
            'other_user': SwipeUserSerializer(chat.other_user(request.user), context={'request': request}).data,
            'limits': {
                'my_count':       chat.my_count(request.user),
                'their_count':    chat.their_count(request.user),
                'limit':          MESSAGE_LIMIT,
                'my_remaining':   max(0, MESSAGE_LIMIT - chat.my_count(request.user)),
                'their_exhausted': chat.their_count(request.user) >= MESSAGE_LIMIT,
            },
        })

    # POST — enviar mensaje
    text = (request.data.get('text') or '').strip()
    if not text:
        return Response({'detail': 'El mensaje no puede estar vacío.'}, status=status.HTTP_400_BAD_REQUEST)

    if chat.my_count(request.user) >= MESSAGE_LIMIT:
        return Response(
            {'detail': 'Has alcanzado el límite de 15 mensajes.', 'code': 'LIMIT_REACHED'},
            status=422,
        )

    if PHONE_PATTERN.search(text):
        return Response(
            {'detail': 'No puedes compartir números de teléfono en el chat.', 'code': 'PHONE_NUMBER_DETECTED'},
            status=422,
        )

    if LINK_PATTERN.search(text):
        return Response(
            {'detail': 'No puedes compartir enlaces en el chat.', 'code': 'LINK_DETECTED'},
            status=422,
        )

    msg = ChatMessage.objects.create(chat=chat, sender=request.user, text=text)
    chat.increment_my_count(request.user)
    chat.last_message_at      = msg.timestamp
    chat.last_message_preview = text[:100]
    if chat.user1 == request.user:
        chat.save(update_fields=['messages_count_user1', 'last_message_at', 'last_message_preview'])
    else:
        chat.save(update_fields=['messages_count_user2', 'last_message_at', 'last_message_preview'])

    return Response(ChatMessageSerializer(msg).data, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def start_direct_chat(request, user_id):
    me = request.user
    try:
        target = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'detail': 'Usuario no encontrado.'}, status=status.HTTP_404_NOT_FOUND)

    if target == me:
        return Response({'detail': 'No puedes iniciar un chat contigo mismo.'}, status=status.HTTP_400_BAD_REQUEST)

    u1, u2 = (me, target) if me.id < target.id else (target, me)

    # Ya existe chat (match mutuo o directo previo) → devolver sin cobrar
    existing = Chat.objects.filter(user1=u1, user2=u2).first()
    if existing:
        return Response({
            'chat':    ChatSerializer(existing, context={'request': request}).data,
            'charged': False,
        })

    # Verificar saldo
    try:
        profile = me.profile
    except UserProfile.DoesNotExist:
        return Response({'detail': 'Perfil no encontrado.'}, status=status.HTTP_404_NOT_FOUND)

    if profile.coins < 5:
        return Response(
            {'detail': 'No tienes suficientes monedas. Necesitas al menos 5.', 'code': 'INSUFFICIENT_COINS'},
            status=402,
        )

    profile.coins -= 5
    profile.save(update_fields=['coins'])

    chat = Chat.objects.create(user1=u1, user2=u2, origin='direct_message', initiated_by=me)
    CoinTransaction.objects.create(user=me, amount=-5, reason='direct_message_unlock', chat=chat)

    return Response({
        'chat':    ChatSerializer(chat, context={'request': request}).data,
        'charged': True,
    }, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def chat_limits(request, chat_id):
    chat, err = _get_chat_or_403(request, chat_id)
    if err:
        return err
    return Response({
        'my_count':       chat.my_count(request.user),
        'their_count':    chat.their_count(request.user),
        'limit':          MESSAGE_LIMIT,
        'my_remaining':   max(0, MESSAGE_LIMIT - chat.my_count(request.user)),
        'their_exhausted': chat.their_count(request.user) >= MESSAGE_LIMIT,
    })
