from django.contrib.auth.models import User
from django.db import models

FACULTAD_CHOICES = [
    ('Ingeniería', 'Ingeniería'),
    ('Ciencias Económicas', 'Ciencias Económicas'),
    ('Ciencias Humanas', 'Ciencias Humanas'),
    ('Ciencias Básicas', 'Ciencias Básicas'),
]

GENERO_CHOICES = [
    ('Masculino', 'Masculino'),
    ('Femenino', 'Femenino'),
    ('No binario', 'No binario'),
    ('Prefiero no decir', 'Prefiero no decir'),
]

CHAT_ORIGIN_CHOICES = [
    ('mutual_match', 'Match mutuo'),
    ('direct_message', 'Mensaje directo'),
]

MESSAGE_LIMIT = 15


class UserProfile(models.Model):
    user        = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    nombre      = models.CharField(max_length=100)
    edad        = models.PositiveIntegerField(null=True, blank=True)
    carrera     = models.CharField(max_length=120, blank=True)
    facultad    = models.CharField(max_length=120, choices=FACULTAD_CHOICES, blank=True)
    semestre    = models.PositiveSmallIntegerField(null=True, blank=True)
    genero      = models.CharField(max_length=30, choices=GENERO_CHOICES, blank=True)
    bio         = models.TextField(max_length=500, blank=True)
    foto        = models.ImageField(upload_to='fotos/', blank=True, null=True)
    coins       = models.PositiveIntegerField(default=20)
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'{self.nombre} ({self.user.email})'


class Like(models.Model):
    from_user   = models.ForeignKey(User, on_delete=models.CASCADE, related_name='likes_sent')
    to_user     = models.ForeignKey(User, on_delete=models.CASCADE, related_name='likes_received')
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('from_user', 'to_user')

    def __str__(self):
        return f'{self.from_user.email} → {self.to_user.email}'


class Match(models.Model):
    user1       = models.ForeignKey(User, on_delete=models.CASCADE, related_name='matches_as_user1')
    user2       = models.ForeignKey(User, on_delete=models.CASCADE, related_name='matches_as_user2')
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user1', 'user2')

    def __str__(self):
        return f'Match: {self.user1.email} ↔ {self.user2.email}'

    def involves(self, user):
        return self.user1 == user or self.user2 == user

    def other_user(self, user):
        return self.user2 if self.user1 == user else self.user1


class Chat(models.Model):
    user1                = models.ForeignKey(User, on_delete=models.CASCADE, related_name='chats_as_user1')
    user2                = models.ForeignKey(User, on_delete=models.CASCADE, related_name='chats_as_user2')
    origin               = models.CharField(max_length=20, choices=CHAT_ORIGIN_CHOICES, default='mutual_match')
    initiated_by         = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='chats_initiated')
    match                = models.OneToOneField(Match, null=True, blank=True, on_delete=models.SET_NULL, related_name='chat')
    messages_count_user1 = models.PositiveSmallIntegerField(default=0)
    messages_count_user2 = models.PositiveSmallIntegerField(default=0)
    last_message_at      = models.DateTimeField(null=True, blank=True)
    last_message_preview = models.CharField(max_length=150, blank=True)
    last_seen_user1      = models.DateTimeField(null=True, blank=True)
    last_seen_user2      = models.DateTimeField(null=True, blank=True)
    created_at           = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user1', 'user2')

    def __str__(self):
        return f'Chat [{self.origin}]: {self.user1.email} ↔ {self.user2.email}'

    def involves(self, user):
        return self.user1 == user or self.user2 == user

    def other_user(self, user):
        return self.user2 if self.user1 == user else self.user1

    def my_count(self, user):
        return self.messages_count_user1 if self.user1 == user else self.messages_count_user2

    def their_count(self, user):
        return self.messages_count_user2 if self.user1 == user else self.messages_count_user1

    def increment_my_count(self, user):
        if self.user1 == user:
            self.messages_count_user1 += 1
        else:
            self.messages_count_user2 += 1


class ChatMessage(models.Model):
    chat        = models.ForeignKey(Chat, on_delete=models.CASCADE, related_name='messages')
    sender      = models.ForeignKey(User, on_delete=models.CASCADE, related_name='chat_messages_sent')
    text        = models.TextField()
    timestamp   = models.DateTimeField(auto_now_add=True)
    is_blocked  = models.BooleanField(default=False)

    class Meta:
        ordering = ['timestamp']

    def __str__(self):
        return f'[Chat {self.chat_id}] {self.sender.email}: {self.text[:40]}'


class Report(models.Model):
    REASON_CHOICES = [
        ('spam',        'Spam o publicidad'),
        ('fake',        'Perfil falso'),
        ('harassment',  'Acoso o conducta inapropiada'),
        ('underage',    'Menor de edad'),
        ('other',       'Otro'),
    ]
    reporter   = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reports_sent')
    reported   = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reports_received')
    reason     = models.CharField(max_length=20, choices=REASON_CHOICES)
    detail     = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('reporter', 'reported')

    def __str__(self):
        return f'{self.reporter.email} reportó a {self.reported.email} ({self.reason})'


class CoinRequest(models.Model):
    STATUS_CHOICES = [
        ('pending',  'Pendiente'),
        ('approved', 'Aprobada'),
        ('rejected', 'Rechazada'),
    ]
    user        = models.ForeignKey(User, on_delete=models.CASCADE, related_name='coin_requests')
    amount      = models.PositiveIntegerField()
    reason      = models.TextField(blank=True)
    status      = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='coin_requests_reviewed')
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.user.email} solicita {self.amount} monedas [{self.status}]'


class CoinTransaction(models.Model):
    REASON_CHOICES = [
        ('welcome_bonus', 'Bonus de bienvenida'),
        ('direct_message_unlock', 'Mensaje directo'),
        ('recharge', 'Recarga'),
    ]
    user       = models.ForeignKey(User, on_delete=models.CASCADE, related_name='coin_transactions')
    amount     = models.IntegerField()
    reason     = models.CharField(max_length=30, choices=REASON_CHOICES)
    chat       = models.ForeignKey(Chat, null=True, blank=True, on_delete=models.SET_NULL, related_name='coin_transactions')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.user.email}: {self.amount:+d} ({self.reason})'
