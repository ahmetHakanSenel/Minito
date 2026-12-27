# Ekran envanteri

Tarih: 27 Aralık 2026. Dokunulabilen öğeler koddan betikle çıkarıldı. M001–M025 aynı gün koddan denetlendi (4 K, 21 ✗; bulgular 3. bölümde), kalanı henüz denetlenmedi. Amaç: neye bakılmadığı görünsün.

| İşaret | Anlamı |
|---|---|
| ☐ | Bakılmadı |
| K | Kod okundu, sorun görülmedi |
| ✓ | Uygulama çalışırken ya da testte görüldü |
| ✗ | Sorun var |
| – | Bu ekranda yok |

- **K, ✓ değildir.** Hizalama, klavye, taşma ve hız koddan anlaşılmaz.
- Satır numaraları yukarıdaki tarihe aittir, kod değişince kayar. Öğeyi numarasıyla değil bileşeni ve yazısıyla bulun.
- Ekrana öğe eklenince aynı değişiklikte buraya satırı eklenir; silinen öğenin satırı silinir, numarası yeniden kullanılmaz.
- Değişkenden gelen yazılar `kod` biçiminde durur. "(yazısız)" satırında betik yazıyı bulamadı: ya simge düğmesi ya da yazısı başka bileşende. Ekran okuyucu etiketi ayrıca denetlenmeli.
- Betik `on…` işleyicilerini ve açılan pencereleri tanır. Sistem geri tuşu, bildirimler ve uygulama kısayolları listede yoktur.

## 1. Ekranlar ve durumları

13 ekran. Yazılar iki dilde de (`tr.json`, `en.json`) denetlenir.

| Ekran | Yükleniyor | Boş | Hata | Çevrimdışı | Küçük ekran | Büyük yazı | Klavye | Ekran okuyucu | TR | EN |
|---|---|---|---|---|---|---|---|---|---|---|
| `app/account.tsx` | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| `app/focus.tsx` | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| `app/history.tsx` | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| `app/index.tsx` | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| `app/login.tsx` | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| `app/panic.tsx` | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| `app/planner.tsx` | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| `app/privacy.tsx` | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| `app/settings.tsx` | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| `app/sounds.tsx` | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| `app/stats.tsx` | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| `app/success.tsx` | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| `app/timer.tsx` | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |

## 2. Dokunulan öğeler

195 satır.

### app/account.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M001 | 22 | AccountScreen | pencere `dialog.alert` | Planların güvende / Artık her cihazdan giriş yapabilirsin. | K |
| M002 | 29 | AccountScreen | TouchableOpacity `onPress` | Geri | ✗ |
| M003 | 41 | AccountScreen | AuthForm `onDone` | Planların kaybolmasın / Hesap açarsan planların yeni telefonuna da gelir ve her gün daha çok plan yapabilirsin. | ✗ |

### app/focus.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M004 | 340 | FocusModeScreen | TouchableOpacity `onPress` | Ana ekrana dön | ✗ |
| M005 | 373 | FocusModeScreen | ConfettiAnimation `onComplete` | (yazısız) | ✗ |
| M006 | 434 | FocusModeScreen | TouchableOpacity `onPress` | Hazırım | K |
| M007 | 465 | FocusModeScreen | FocusCard `onNext, onPrevious, onComplete, onToggleTimer` | (yazısız) | ✗ |
| M008 | 478 | FocusModeScreen | StuckHelp `onPick` | (yazısız) | ✗ |
| M009 | 488 | FocusModeScreen | InlineTimer `onCompletionStateChange` | (yazısız) | K |

### app/history.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M010 | 70 | HistoryScreen | TaskHistoryRow `onOpen, onDelete` | (yazısız) | ✗ |
| M011 | 106 | HistoryScreen | TouchableOpacity `onPress` | Eski görevler yüklenemedi. / Tekrar dene | ✗ |
| M012 | 124 | HistoryScreen | TouchableOpacity `onPress` | Geri | ✗ |
| M013 | 139 | HistoryScreen | FlatList `onEndReached, onEndReachedThreshold` | (yazısız) | ✗ |
| M014 | 148 | HistoryScreen | RefreshControl `onRefresh` | (yazısız) | ✗ |

### app/index.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M015 | 204 | HomeScreen | pencere `dialog.confirm` | Şimdilik plan hakkın doldu / Yine de başla / İptal | ✗ |
| M016 | 231 | HomeScreen | pencere `dialog.alert` | Hata / Oturumunun süresi doldu. Lütfen yeniden giriş yap. | ✗ |
| M017 | 236 | HomeScreen | pencere `dialog.alert` | Hata / Bilinmeyen bir hata oluştu | ✗ |
| M018 | 253 | HomeScreen | pencere `dialog.alert` | Bunu adımlara bölemiyorum / Yazılış biçimindeki bir şey Minito'nun yardım edebileceği alanın dışında kalıyor. Görevi başka bir şekilde anlatmayı dener misin? | K |
| M019 | 321 | HomeScreen | TouchableOpacity `onPress` | (yazısız) | ✗ |
| M020 | 332 | HomeScreen | TouchableOpacity `onPress` | Adını ekle | ✗ |
| M021 | 347 | HomeScreen | TouchableOpacity `onPress` | Hesap oluştur | ✗ |
| M022 | 362 | HomeScreen | HeaderUserWidget `onPress` | (yazısız) | ✗ |
| M023 | 366 | HomeScreen | ServiceNotice `onRetry` | (yazısız) | ✗ |
| M024 | 374 | HomeScreen | DisplayNameEditor `onSave, onClose` | (yazısız) | ✗ |
| M025 | 404 | HomeScreen | TouchableOpacity `onPress` | Kaldığın yerden devam et / Görevin / Adım {{current}} / {{total}} | ✗ |
| M026 | 421 | HomeScreen | TouchableOpacity `onPress` | Yarım kalan oturumu kapat | ☐ |
| M027 | 430 | HomeScreen | TouchableOpacity `onPress` | `reminder.due.isToday ? 'reminder.today' : 'reminder.tomorrow'` / Sonra hatırlat | ☐ |
| M028 | 458 | HomeScreen | TaskInput `onChangeText, onSubmit` | (yazısız) | ☐ |
| M029 | 474 | HomeScreen | ExampleTasks `onStart` | (yazısız) | ☐ |
| M030 | 477 | HomeScreen | TaskHistoryList `onOpen, onDelete, onRetry, onSeeAll` | (yazısız) | ☐ |
| M031 | 492 | HomeScreen | ReminderSheet `onPick, onRemove, onClose` | (yazısız) | ☐ |
| M032 | 501 | HomeScreen | DashboardModal `onNavigate` | (yazısız) | ☐ |

### app/login.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M033 | 21 | LoginScreen | PasswordResetForm `onClose` | (yazısız) | ☐ |
| M034 | 29 | LoginScreen | AuthForm `onForgotPassword` | En zoru başlamak / Minito'ya hoş geldin / Bir iş yaz. Küçük bir ilk adım al. | ☐ |

### app/panic.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M035 | 57 | PanicScreen | TouchableOpacity `onPress` | Kapat | ☐ |

### app/planner.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M036 | 183 | AddProjectModal | Modal `onRequestClose` | Yeni proje / Kapat / Proje adı | ☐ |
| M037 | 202 | AddProjectModal | TouchableOpacity `onPress` | Kapat | ☐ |
| M038 | 226 | AddProjectModal | TextInput `onChangeText` | Örn: Bitirme tezi | ☐ |
| M039 | 244 | AddProjectModal | TouchableOpacity `onPress` | `PROJECT_COLOR_NAMES[color]` | ☐ |
| M040 | 264 | AddProjectModal | TouchableOpacity `onPress` | Adımlar hazırlanıyor… / Minito'dan adım iste | ☐ |
| M041 | 283 | AddProjectModal | TouchableOpacity `onPress` | Şimdi değil | ☐ |
| M042 | 290 | AddProjectModal | TouchableOpacity `onPress` | İzin ver | ☐ |
| M043 | 307 | AddProjectModal | TouchableOpacity `onPress` | `task` | ☐ |
| M044 | 344 | AddProjectModal | TextInput `onChangeText, onSubmitEditing` | Yeni görev ekle… | ☐ |
| M045 | 357 | AddProjectModal | TouchableOpacity `onPress` | Alt görev ekle | ☐ |
| M046 | 378 | AddProjectModal | TouchableOpacity `onPress` | {{title}} görevini kaldır | ☐ |
| M047 | 394 | AddProjectModal | TouchableOpacity `onPress` | Proje oluştur | ☐ |
| M048 | 704 | PlannerScreen | TouchableOpacity `onPress` | Yeni proje | ☐ |
| M049 | 722 | PlannerScreen | TouchableOpacity `onPress` | Geri | ☐ |
| M050 | 760 | PlannerScreen | ProjectCard `onToggle` | (yazısız) | ☐ |
| M051 | 775 | PlannerScreen | AddProjectModal `onClose, onAdd, onCrisis` | (yazısız) | ☐ |

### app/privacy.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M052 | 54 | Button | AnimatedTouchableOpacity `onPress` | `title` | ☐ |
| M053 | 93 | Choice | Switch `onValueChange` | `title` | ☐ |
| M054 | 136 | PrivacyScreen | pencere `dialog.alert` | Hata / Veri dışa aktarılamadı | ☐ |
| M055 | 154 | PrivacyScreen | pencere `dialog.alert` | Başarılı / Verilerin dışa aktarıldı ve paylaşıma hazır | ☐ |
| M056 | 161 | PrivacyScreen | pencere `dialog.alert` | Hata / Veri dışa aktarılamadı | ☐ |
| M057 | 166 | PrivacyScreen | pencere `dialog.alert` | Hata / Veri dışa aktarılamadı | ☐ |
| M058 | 174 | PrivacyScreen | pencere `dialog.alert` | Hata / Hesap silinemedi | ☐ |
| M059 | 178 | PrivacyScreen | pencere `dialog.confirm` | Hesabı Sil / Hesabını silmek istediğinden emin misin? Bu işlem geri alınamaz. Tüm verilerin kalıcı olarak silinecek. / Sil / İptal | ☐ |
| M060 | 198 | PrivacyScreen | pencere `dialog.alert` | Başarılı / Hesabın silindi | ☐ |
| M061 | 208 | PrivacyScreen | pencere `dialog.alert` | Hata / Hesap silinemedi | ☐ |
| M062 | 219 | PrivacyScreen | TouchableOpacity `onPress` | Geri | ☐ |
| M063 | 252 | PrivacyScreen | Choice `onChange` | Yapay zekâ ile kişisel plan / Sana özel adımlar için yazdığın metin OpenAI'ye gönderilir. Bir adımda takılırsan o adım ve seçtiğin neden de gönderilir. Adın ve e-posta adresin gönderilmez. İzin vermezsen Minito hazır, genel adımlarla çalışır. | ☐ |
| M064 | 258 | PrivacyScreen | Choice `onChange` | Minito'yu geliştirmeye yardım et / Gerçekten işe yarayıp yaramadığını görmek için ilk adımı ya da bir odak oturumunu bitirmen gibi birkaç anı sayarız. Yazdıkların ve ne kadar odaklandığın bu sayıma hiç girmez. | ☐ |
| M065 | 278 | PrivacyScreen | Button `onPress` | Verileri Dışa Aktar | ☐ |
| M066 | 294 | PrivacyScreen | Button `onPress` | Hesabı Sil | ☐ |
| M067 | 307 | PrivacyScreen | Button `onPress` | Çıkış Yap | ☐ |

### app/settings.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M068 | 59 | SettingRow | TouchableOpacity `onPress` | (yazısız) | ☐ |
| M069 | 110 | SettingsScreen | pencere `dialog.confirm` | İptal | ☐ |
| M070 | 135 | SettingsScreen | TouchableOpacity `onPress` | Geri | ☐ |
| M071 | 163 | SettingsScreen | TouchableOpacity `onPress` | (yazısız) | ☐ |
| M072 | 189 | SettingsScreen | Switch `onValueChange` | Titreşim | ☐ |
| M073 | 205 | SettingsScreen | Switch `onValueChange` | Bitiş sesi | ☐ |
| M074 | 222 | SettingsScreen | Switch `onValueChange` | Süre bitince haber ver | ☐ |
| M075 | 232 | SettingsScreen | SettingRow `onPress` | Tam vaktinde gelmesine izin ver | ☐ |
| M076 | 242 | SettingsScreen | SettingRow `onPress` | Gizlilik ve veri | ☐ |
| M077 | 248 | SettingsScreen | SettingRow `onPress` | Gizlilik politikası | ☐ |
| M078 | 255 | SettingsScreen | SettingRow `onPress` | Kullanım koşulları | ☐ |
| M079 | 262 | SettingsScreen | SettingRow `onPress` | Yardım ve SSS | ☐ |
| M080 | 273 | SettingsScreen | SettingRow `onPress` | Hesap oluştur | ☐ |
| M081 | 279 | SettingsScreen | SettingRow `onPress` | Çıkış yap | ☐ |
| M082 | 290 | SettingsScreen | TouchableOpacity `onLongPress` | Minito v{{version}} | ☐ |

### app/sounds.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M083 | 23 | SoundsScreen | TouchableOpacity `onPress` | Geri | ☐ |

### app/stats.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M084 | 103 | AnalyticsScreen | TouchableOpacity `onPress` | Geri | ☐ |

### app/success.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M085 | 77 | SuccessScreen | TouchableOpacity `onPress` | `params.example ? 'success.writeOwn' : 'success.breakAnother'` | ☐ |

### app/timer.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M086 | 160 | TimerScreen | SessionComplete `onTaskDone, onMore, onLater` | `title` | ☐ |
| M087 | 181 | TimerScreen | FocusTimer `onClock, onEnd, onCancel` | `title` | ☐ |

### src/components/ConfettiAnimation.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M088 | 69 | ConfettiAnimation | ConfettiCannon `onAnimationEnd` | (yazısız) | ☐ |
| M089 | 85 | ConfettiAnimation | ConfettiCannon `onAnimationEnd` | (yazısız) | ☐ |

### src/components/FocusCard.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M090 | 112 | FocusCard | TouchableOpacity `onPress` | Sayacı gizle / Bu adıma sayaç ekle | ☐ |
| M091 | 151 | FocusCard | TouchableOpacity `onPress` | Geri | ☐ |
| M092 | 162 | FocusCard | AnimatedTouchableOpacity `onPress` | YAPTIM / İleri | ☐ |

### src/components/InlineTimer.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M093 | 244 | InlineTimer | TouchableOpacity `onPress` | Sıfırla | ☐ |
| M094 | 262 | InlineTimer | DurationWheels `onChange, onTurning` | (yazısız) | ☐ |
| M095 | 270 | InlineTimer | TouchableOpacity `onPress` | Tamam | ☐ |
| M096 | 293 | InlineTimer | TouchableOpacity `onPress` | Ayarla | ☐ |
| M097 | 325 | InlineTimer | AnimatedTouchable `onPress` | Alarmı durdur | ☐ |
| M098 | 337 | InlineTimer | TouchableOpacity `onPress` | Bir dakika çıkar | ☐ |
| M099 | 347 | InlineTimer | AnimatedTouchable `onPress` | Duraklat / Devam et / Başla | ☐ |
| M100 | 368 | InlineTimer | TouchableOpacity `onPress` | Bir dakika ekle | ☐ |

### src/components/PanicKit.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M101 | 33 | PanicKit | TouchableOpacity `onPress` | Ara: {{number}} | ☐ |

### src/components/TaskInput.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M102 | 95 | TaskInput | TextInput `onChangeText` | `inputPlaceholder` / Neyi erteliyorsun? | ☐ |
| M103 | 129 | TaskInput | AnimatedTouchableOpacity `onPress` | Minito'luyor... / Minito'la! | ☐ |

### src/components/audio/FloatingAudioButton.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M104 | 82 | FloatingAudioButton | TouchableOpacity `onPress, onLongPress` | Odak Sesleri | ☐ |
| M105 | 93 | FloatingAudioButton | SoundArt `onScreen` | (yazısız) | ☐ |
| M106 | 106 | FloatingAudioButton | BottomSheet `onClose` | Odak Sesleri | ☐ |
| M107 | 107 | FloatingAudioButton | SoundList `onScreen` | (yazısız) | ☐ |

### src/components/audio/SoundList.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M108 | 28 | SoundList | TouchableOpacity `onPress` | ``audio.tracks.${track.id}.name`` | ☐ |
| M109 | 41 | SoundList | SoundArt `onScreen` | (yazısız) | ☐ |

### src/components/feedback/Dialog.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M110 | 78 | DialogProvider | Modal `onRequestClose` | Tamam | ☐ |
| M111 | 111 | DialogProvider | TouchableOpacity `onPress` | `open.cancelLabel` | ☐ |
| M112 | 124 | DialogProvider | TouchableOpacity `onPress` | Tamam | ☐ |

### src/components/feedback/EmptyState.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M113 | 37 | EmptyState | TouchableOpacity `onPress` | (yazısız) | ☐ |

### src/components/feedback/RouteErrorBoundary.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M114 | 35 | RouteErrorBoundary | TouchableOpacity `onPress` | (yazısız) | ☐ |

### src/components/layout/BottomSheet.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M115 | 87 | BottomSheet | Pressable `onPress` | Kapat | ☐ |

### src/components/layout/HeaderUserWidget.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M116 | 35 | HeaderUserWidget | AnimatedTouchableOpacity `onPress` | (yazısız) | ☐ |

### src/components/planner/ProjectCard.tsx

Kullanan ekran: planner

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M117 | 97 | TaskItem | TouchableOpacity `onPress` | `task.title` | ☐ |
| M118 | 112 | TaskItem | TouchableOpacity `onPress` | {{title}} için odak oturumu başlat | ☐ |
| M119 | 134 | TaskItem | TouchableOpacity `onPress` | {{title}} için odak oturumu başlat | ☐ |
| M120 | 166 | NextStepPreview | TouchableOpacity `onPress` | {{title}} için odak oturumu başlat | ☐ |
| M121 | 204 | AddTaskRow | TextInput `onChangeText, onSubmitEditing` | Yeni görev ekle… / Alt görev ekle | ☐ |
| M122 | 217 | AddTaskRow | TouchableOpacity `onPress` | Alt görev ekle | ☐ |
| M123 | 265 | ProjectCard | pencere `dialog.confirm` | Bu proje silinsin mi? / “{{title}}” ve adımları tüm cihazlarından silinsin mi? / Sil / İptal | ☐ |
| M124 | 323 | ProjectCard | AnimatedTouchableOpacity `onPress, onLongPress` | `project.title` | ☐ |
| M125 | 356 | ProjectCard | NextStepPreview `onStartFocus` | (yazısız) | ☐ |
| M126 | 370 | ProjectCard | TaskItem `onToggle, onStartFocus` | (yazısız) | ☐ |
| M127 | 379 | ProjectCard | AddTaskRow `onAdd` | (yazısız) | ☐ |
| M128 | 389 | ProjectCard | TouchableOpacity `onPress` | Bu proje silinsin mi? | ☐ |

### src/components/time/DurationWheels.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M129 | 78 | DurationWheels | View `onTouchStart` | Saat / sa / Dakika | ☐ |
| M130 | 155 | Wheel | View `onAccessibilityAction` | `label` | ☐ |
| M131 | 166 | Wheel | WheelPicker `onValueChanging, onValueChanged` | (yazısız) | ☐ |

### src/components/timer/FocusTimer.tsx

Kullanan ekran: timer

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M132 | 387 | FocusTimer | RoundButton `onPress` | Oturumu bitir | ☐ |
| M133 | 395 | FocusTimer | RoundButton `onPress` | Sesi kapat / Sesi aç | ☐ |
| M134 | 418 | FocusTimer | TouchableOpacity `onPress` | Bitir | ☐ |
| M135 | 423 | FocusTimer | TouchableOpacity `onPress` | Devam et | ☐ |
| M136 | 435 | FocusTimer | TouchableOpacity `onPress` | Saati çevir | ☐ |
| M137 | 444 | FocusTimer | TouchableOpacity `onPress` | Devam et / Duraklat | ☐ |
| M138 | 457 | FocusTimer | TouchableOpacity `onPress` | Beş dakika ekle | ☐ |
| M139 | 482 | FocusTimer | Pressable `onPress` | (yazısız) | ☐ |
| M140 | 549 | RoundButton | TouchableOpacity `onPress` | `label` | ☐ |

### src/components/timer/SessionComplete.tsx

Kullanan ekran: timer

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M141 | 67 | SessionComplete | TouchableOpacity `onPress` | Görev tamamlandı | ☐ |
| M142 | 77 | SessionComplete | TouchableOpacity `onPress` | 5 dakika daha | ☐ |
| M143 | 87 | SessionComplete | TouchableOpacity `onPress` | Sonra devam ederim | ☐ |

### src/features/auth/controller/useLeaveAccount.ts

Kullanan ekran: privacy, settings

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M144 | 22 | – | pencere `dialog.confirm` | Planların silinsin ve çıkılsın mı? / Minito'yu hesapsız kullanıyorsun; çıkarsan bu planlara bir daha kimse ulaşamaz. Bu yüzden çıkış yapınca kalıcı olarak silinirler.

Onları korumak için önce hesap oluştur. / Sil ve çık / Kal | ☐ |
| M145 | 48 | – | pencere `dialog.alert` | Hata / `isGuest ? 'errors.deleteFailed' : 'errors.signOutFailed'` | ☐ |

### src/features/auth/ui/AuthForm.tsx

Kullanan ekran: account, login

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M146 | 54 | LegalNote | TouchableOpacity `onPress` | (yazısız) | ☐ |
| M147 | 204 | AuthForm | TouchableOpacity `onPress` | Başla | ☐ |
| M148 | 220 | AuthForm | TouchableOpacity `onPress` | Hesabım var | ☐ |
| M149 | 268 | AuthForm | TextInput `onChangeText, onSubmitEditing` | Sana nasıl hitap edelim? | ☐ |
| M150 | 285 | AuthForm | TextInput `onChangeText, onSubmitEditing` | E-posta | ☐ |
| M151 | 303 | AuthForm | TextInput `onChangeText, onSubmitEditing` | Şifre | ☐ |
| M152 | 320 | AuthForm | TouchableOpacity `onPress` | Hesap Oluştur / Giriş Yap | ☐ |
| M153 | 336 | AuthForm | TouchableOpacity `onPress` | Şifreni mi unuttun? | ☐ |
| M154 | 350 | AuthForm | TouchableOpacity `onPress` | Zaten hesabın var mı? Giriş yap / Hesabın yok mu? Kayıt ol | ☐ |
| M155 | 369 | AuthForm | TouchableOpacity `onPress` | Google ile Devam Et | ☐ |
| M156 | 388 | AuthForm | AppleAuthentication.AppleAuthenticationButton `onPress` | (yazısız) | ☐ |

### src/features/auth/ui/DisplayNameEditor.tsx

Kullanan ekran: index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M157 | 49 | DisplayNameEditor | TextInput `onChangeText, onSubmitEditing` | Adın ya da takma adın / Sana nasıl hitap edelim? | ☐ |
| M158 | 68 | DisplayNameEditor | TouchableOpacity `onPress` | İptal / Şimdi değil | ☐ |
| M159 | 77 | DisplayNameEditor | TouchableOpacity `onPress` | Kaydet | ☐ |

### src/features/auth/ui/PasswordResetForm.tsx

Kullanan ekran: login

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M160 | 141 | PasswordResetForm | TouchableOpacity `onPress` | Geri | ☐ |
| M161 | 193 | PasswordResetForm | TextInput `onChangeText, onSubmitEditing` | E-postadaki kod | ☐ |
| M162 | 209 | PasswordResetForm | TextInput `onChangeText, onSubmitEditing` | Yeni şifre | ☐ |
| M163 | 228 | PasswordResetForm | TextInput `onChangeText, onSubmitEditing` | E-posta | ☐ |
| M164 | 247 | PasswordResetForm | TouchableOpacity `onPress` | `isCodeStep ? 'passwordReset.save' : 'passwordReset.send'` | ☐ |
| M165 | 263 | PasswordResetForm | TouchableOpacity `onPress` | {{seconds}} sn sonra yeni kod isteyebilirsin / Yeni kod gönder | ☐ |

### src/features/health/ui/ServiceNotice.tsx

Kullanan ekran: index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M166 | 44 | ServiceNotice | TouchableOpacity `onPress` | Tekrar dene | ☐ |

### src/features/settings/useEndAlert.ts

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M167 | 48 | – | pencere `dialog.confirm` | Bildirimler kapalı / Telefonun Minito'nun bildirimlerini engelliyor. Ayarlardan izin verebilirsin. / Ayarları aç / İptal | ☐ |
| M168 | 86 | – | pencere `dialog.confirm` | Süre bitince haber vereyim mi? / Minito'dan çıkıp telefonunu kullanabilirsin. Oturum bitince haber verir. İstemediğin hiçbir şeyi göndermez. / Haber ver / Gerek yok | ☐ |
| M169 | 108 | – | pencere `dialog.confirm` | Tam vaktinde gelsin mi? / Telefonun bildirimi bir süre bekletebilir. Açılan sayfada Minito'nun alarm kurmasına izin verirsen tam vaktinde gelir. / Ayarları aç / Böyle kalsın | ☐ |

### src/features/tasks/controller/useAiConsent.ts

Kullanan ekran: index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M170 | 22 | – | pencere `dialog.confirm` | Planını yapay zekâ hazırlıyor / Sana özel adımlar için yazdığın metin OpenAI'ye gönderilir. Bir adımda takılırsan o adım ve seçtiğin neden de gönderilir. Adın ve e-posta adresin gönderilmez. İzin vermezsen Minito hazır, genel adımlarla çalışır. / Seçimini Gizlilik ve Veri ekranından istediğin zaman değiştirebilirsin. / İzin ver | ☐ |

### src/features/tasks/controller/usePlanReminder.ts

Kullanan ekran: index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M171 | 65 | – | pencere `dialog.confirm` | Bildirimler kapalı / Telefonun Minito'nun bildirimlerini engelliyor. Ayarlardan izin verebilirsin. / Ayarları aç / İptal | ☐ |

### src/features/tasks/ui/BreakdownFeedback.tsx

Kullanan ekran: success

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M172 | 54 | BreakdownFeedback | TouchableOpacity `onPress` | `option.labelKey` | ☐ |

### src/features/tasks/ui/ExampleTasks.tsx

Kullanan ekran: index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M173 | 21 | ExampleTasks | TouchableOpacity `onPress` | {{steps}} küçük adım, {{minutes}} dakika | ☐ |

### src/features/tasks/ui/ReminderSheet.tsx

Kullanan ekran: index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M174 | 32 | ReminderSheet | BottomSheet `onClose` | Ne zaman hatırlatayım? | ☐ |
| M175 | 34 | ReminderSheet | TouchableOpacity `onPress` | `kind === 'morning' && new Date(at).getDate() === new Date().getDate() ? 'reminder.thisMorning' : `reminder.${kind}`` | ☐ |
| M176 | 52 | ReminderSheet | TouchableOpacity `onPress` | Hatırlatmayı kaldır | ☐ |

### src/features/tasks/ui/StuckHelp.tsx

Kullanan ekran: focus

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M177 | 47 | StuckHelp | TouchableOpacity `onPress` | Takıldım | ☐ |
| M178 | 66 | StuckHelp | TouchableOpacity `onPress` | ``stuck.reasons.${reason}`` | ☐ |
| M179 | 77 | StuckHelp | TouchableOpacity `onPress` | Vazgeç | ☐ |

### src/features/tasks/ui/TaskHistoryList.tsx

Kullanan ekran: history, index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M180 | 49 | TaskHistoryRow | TouchableOpacity `onPress, onLongPress` | Tamamlandı / {{done}}/{{total}} adım | ☐ |
| M181 | 123 | TaskHistoryList | TaskHistoryRow `onOpen, onDelete` | (yazısız) | ☐ |
| M182 | 144 | TaskHistoryList | TouchableOpacity `onPress` | Tekrar dene | ☐ |
| M183 | 167 | TaskHistoryList | TouchableOpacity `onPress` | Tümünü gör | ☐ |

### src/features/tasks/ui/confirmDeleteBreakdown.ts

Kullanan ekran: history, index

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M184 | 17 | – | pencere `dialog.confirm` | Bu görev silinsin mi? / Tüm cihazlarından kaldırılacak. / Sil / İptal | ☐ |
| M185 | 29 | – | pencere `dialog.alert` | Hata / Silinemedi. Lütfen tekrar dene. | ☐ |

### src/modals/DashboardModal.tsx

Kullanan ekran: index, planner

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M186 | 96 | DashboardModal | TouchableOpacity `onPress` | Kapat | ☐ |
| M187 | 113 | DashboardModal | TouchableOpacity `onPress` | `label` | ☐ |

### src/modals/SessionSetupModal.tsx

Kullanan ekran: index, planner

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M188 | 50 | StartButton | TouchableOpacity `onPress` | Başlat | ☐ |
| M189 | 210 | SessionSetupModal | TouchableOpacity `onPress` | Kapat | ☐ |
| M190 | 234 | SessionSetupModal | TouchableOpacity `onPress` | {{count}} dk | ☐ |
| M191 | 250 | SessionSetupModal | DurationWheels `onChange, onTurning` | (yazısız) | ☐ |
| M192 | 279 | SessionSetupModal | TrackChip `onPress` | Sessiz | ☐ |
| M193 | 286 | SessionSetupModal | TrackChip `onPress` | ``audio.tracks.${track.id}.name`` | ☐ |
| M194 | 298 | SessionSetupModal | StartButton `onPress` | (yazısız) | ☐ |
| M195 | 315 | TrackChip | TouchableOpacity `onPress` | (yazısız) | ☐ |

## 3. Bulgular

### M001–M025 (27 Aralık 2026)

Kod okunarak bulundu, uygulama çalıştırılmadı. Hiçbiri düzeltilmedi. Önem sırasıyla:

| No | Önem | Sorun | Yer |
|---|---|---|---|
| M022 | Yüksek | Menü düğmesinin ekran okuyucu adı ve rolü yok; ölçüsü 44. | `HeaderUserWidget.tsx:35` |
| M025 | Orta | Silinen görev "Kaldığın yerden devam et" kartında kalıyor ve oradan açılabiliyor: silme, kayıtlı oturumu temizlemiyor. Çift dokunuş odak ekranını iki kez açabilir. | `taskRepository.ts:262`, `app/index.tsx:178` |
| M005 | Orta | Plan, konfeti bitince (yaklaşık 3,4 sn) tamamlanmış sayılıyor. O sırada geri tuşuna basılırsa kayıt yapılmaz (cihazda doğrulanmalı). Konfeti "hareketi azalt" ayarına da uymuyor. | `app/focus.tsx:373`, `ConfettiAnimation.tsx` |
| M007 | Orta | "Sayacı gizle" çalışan geri sayımı sormadan siliyor. "Hareketi azalt" açıkken adım kutlaması görünmüyor, yaklaşık 1 sn boş bekleniyor (cihazda doğrulanmalı). Önceki adım okunun etiketi yalnızca "Geri". | `app/focus.tsx:482`, `PremiumStepAnimation.tsx:115` |
| M014 | Orta | Liste doluyken yenileme başarısız olursa hiçbir şey söylenmiyor, sonraki sayfalar da yüklenmiyor. | `useTaskHistory.ts:30`, `:52` |
| M013 | Orta | Bir görev açıp dönünce liste ilk 20 kayda iniyor, kişi yerini kaybediyor. | `app/history.tsx:48` |
| M015 | Orta | "Yine de başla" yazılan işi siliyor; açılan ekran ise sonra yeniden denemeyi öneriyor. | `app/index.tsx:210` |
| M017 | Orta | "Bilinmeyen bir hata oluştu" ne yapılacağını söylemiyor. Oturumu yenilenemeyen misafir de bunu görüyor. | `app/index.tsx:236` |
| M003 | Orta | Hesap açılırken geri dönülürse, iş bitince uygulama bir kez daha geri gidiyor. | `app/account.tsx:20`, `AuthForm.tsx` |
| M023 | Düşük | "Tekrar dene" başarılı olsa da çevrimdışı şeridi kalıyor. "AI servisi" yazıyor, başka yerlerde "yapay zekâ". Dokunma alanı küçük. | `app/index.tsx:244`, `tr.json:353` |
| M021 | Düşük | Görünen yazı "Planlarımı sakla", ekran okuyucu etiketi "Hesap oluştur". Çift dokunuş ekranı iki kez açabilir. Yükseklik 38,5. | `app/index.tsx:347` |
| M010 | Düşük | Çift dokunuş odak ekranını iki kez açabilir. Aynı şeye "görev" ve "plan" deniyor (EN'de de karışık). | `app/history.tsx:54` |
| M016 | Düşük | "Hata / Tamam" penceresinde "Tamam" oturumu kapatıyor; düğme bunu söylemiyor. | `app/index.tsx:231` |
| M024 | Düşük | "İptal / Şimdi değil" düğmesinin rolü yok; iki düğme de 48'den küçük. | `DisplayNameEditor.tsx:68` |
| M011 | Düşük | Aynı "Tekrar dene" EN'de "Retry" ve "Try again"; TR'de "yeniden dene" de geçiyor. | `en.json`, `tr.json` |
| M002, M004, M008, M012, M019, M020 | Düşük | Dokunma alanı 48'in altında (yaklaşık 26–46). | ilgili satırlar |

- `rem` 14 olarak derleniyor (NativeWind varsayılanı): `h-11` 38,5, `h-10` 35 eder.
- Listede satırı olmayan öğe: `app/history.tsx:91`, boş ekrandaki "Tekrar dene". Bileşenin kendisi M113'te.
- Satırı olmayan ek bulgu, iOS'tan önce yüksek: `app/focus.tsx` adım görünümünde çıkış düğmesi yok. Ekran `fullScreenModal` açılıyor (`app/_layout.tsx:60`), iOS'ta geri tuşu da yok; kişi planı bitirmeden çıkamayabilir. iOS cihazında doğrulanmalı.
