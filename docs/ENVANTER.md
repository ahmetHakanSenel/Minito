# Ekran envanteri

Tarih: 27 Aralık 2026. Dokunulabilen öğeler koddan betikle çıkarıldı. M001–M125 aynı gün koddan denetlendi, 31 satır düzeltildi: şimdi 69 K, 57 ✗ (bulgular 3. bölümde). Kalan 72 satır henüz denetlenmedi. Amaç: neye bakılmadığı görünsün.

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

197 satır.

### app/account.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M001 | 22 | AccountScreen | pencere `dialog.alert` | Planların güvende / Artık her cihazdan giriş yapabilirsin. | K |
| M002 | 29 | AccountScreen | TouchableOpacity `onPress` | Geri | ✗ |
| M003 | 41 | AccountScreen | AuthForm `onDone` | Planların kaybolmasın / Hesap açarsan planların yeni telefonuna da gelir ve her gün daha çok plan yapabilirsin. | K |

### app/focus.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M004 | 340 | FocusModeScreen | TouchableOpacity `onPress` | Ana ekrana dön | ✗ |
| M005 | 373 | FocusModeScreen | ConfettiAnimation `onComplete` | (yazısız) | K |
| M006 | 434 | FocusModeScreen | TouchableOpacity `onPress` | Hazırım | K |
| M007 | 465 | FocusModeScreen | FocusCard `onNext, onPrevious, onComplete, onToggleTimer` | (yazısız) | K |
| M008 | 478 | FocusModeScreen | StuckHelp `onPick` | (yazısız) | ✗ |
| M009 | 488 | FocusModeScreen | InlineTimer `onCompletionStateChange` | (yazısız) | K |
| M196 | 397 | FocusModeScreen | TouchableOpacity `onPress` | Kapat | ☐ |
| M198 | 548 | FocusModeScreen | FloatingAudioButton (yalnızca iOS) | Odak Sesleri | K |

### app/history.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M010 | 70 | HistoryScreen | TaskHistoryRow `onOpen, onDelete` | (yazısız) | ✗ |
| M011 | 106 | HistoryScreen | TouchableOpacity `onPress` | Eski görevler yüklenemedi. / Tekrar dene | ✗ |
| M012 | 124 | HistoryScreen | TouchableOpacity `onPress` | Geri | ✗ |
| M013 | 139 | HistoryScreen | FlatList `onEndReached, onEndReachedThreshold` | (yazısız) | K |
| M014 | 148 | HistoryScreen | RefreshControl `onRefresh` | (yazısız) | K |
| M197 | 103 | HistoryScreen | TouchableOpacity `onPress` | Liste yenilenemedi. / Tekrar dene | ☐ |

### app/index.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M015 | 204 | HomeScreen | pencere `dialog.confirm` | Şimdilik plan hakkın doldu / Yine de başla / İptal | K |
| M016 | 231 | HomeScreen | pencere `dialog.alert` | Hata / Oturumunun süresi doldu. Lütfen yeniden giriş yap. | ✗ |
| M017 | 236 | HomeScreen | pencere `dialog.alert` | Plan hazırlanamadı / Yazdığın burada duruyor. Tekrar deneyebilir ya da başka sözlerle yazabilirsin. | K |
| M018 | 253 | HomeScreen | pencere `dialog.alert` | Bunu adımlara bölemiyorum / Yazılış biçimindeki bir şey Minito'nun yardım edebileceği alanın dışında kalıyor. Görevi başka bir şekilde anlatmayı dener misin? | K |
| M019 | 321 | HomeScreen | TouchableOpacity `onPress` | (yazısız) | ✗ |
| M020 | 332 | HomeScreen | TouchableOpacity `onPress` | Adını ekle | ✗ |
| M021 | 347 | HomeScreen | TouchableOpacity `onPress` | Hesap oluştur | ✗ |
| M022 | 362 | HomeScreen | HeaderUserWidget `onPress` | (yazısız) | K |
| M023 | 366 | HomeScreen | ServiceNotice `onRetry` | (yazısız) | ✗ |
| M024 | 374 | HomeScreen | DisplayNameEditor `onSave, onClose` | (yazısız) | ✗ |
| M025 | 404 | HomeScreen | TouchableOpacity `onPress` | Kaldığın yerden devam et / Görevin / Adım {{current}} / {{total}} | K |
| M026 | 421 | HomeScreen | TouchableOpacity `onPress` | Yarım kalan oturumu kapat | K |
| M027 | 430 | HomeScreen | TouchableOpacity `onPress` | `reminder.due.isToday ? 'reminder.today' : 'reminder.tomorrow'` / Sonra hatırlat | ✗ |
| M028 | 458 | HomeScreen | TaskInput `onChangeText, onSubmit` | (yazısız) | K |
| M029 | 474 | HomeScreen | ExampleTasks `onStart` | (yazısız) | K |
| M030 | 477 | HomeScreen | TaskHistoryList `onOpen, onDelete, onRetry, onSeeAll` | (yazısız) | ✗ |
| M031 | 492 | HomeScreen | ReminderSheet `onPick, onRemove, onClose` | (yazısız) | K |
| M032 | 501 | HomeScreen | DashboardModal `onNavigate` | (yazısız) | K |

### app/login.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M033 | 21 | LoginScreen | PasswordResetForm `onClose` | (yazısız) | ✗ |
| M034 | 29 | LoginScreen | AuthForm `onForgotPassword` | En zoru başlamak / Minito'ya hoş geldin / Bir iş yaz. Küçük bir ilk adım al. | K |

### app/panic.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M035 | 57 | PanicScreen | TouchableOpacity `onPress` | Kapat | K |

### app/planner.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M036 | 183 | AddProjectModal | Modal `onRequestClose` | Yeni proje / Kapat / Proje adı | K |
| M037 | 202 | AddProjectModal | TouchableOpacity `onPress` | Kapat | K |
| M038 | 226 | AddProjectModal | TextInput `onChangeText` | Örn: Bitirme tezi | ✗ |
| M039 | 244 | AddProjectModal | TouchableOpacity `onPress` | `PROJECT_COLOR_NAMES[color]` | ✗ |
| M040 | 264 | AddProjectModal | TouchableOpacity `onPress` | Adımlar hazırlanıyor… / Minito'dan adım iste | K |
| M041 | 283 | AddProjectModal | TouchableOpacity `onPress` | Şimdi değil | K |
| M042 | 290 | AddProjectModal | TouchableOpacity `onPress` | İzin ver | K |
| M043 | 307 | AddProjectModal | TouchableOpacity `onPress` | `task` | ✗ |
| M044 | 344 | AddProjectModal | TextInput `onChangeText, onSubmitEditing` | Yeni görev ekle… | K |
| M045 | 357 | AddProjectModal | TouchableOpacity `onPress` | Alt görev ekle | ✗ |
| M046 | 378 | AddProjectModal | TouchableOpacity `onPress` | {{title}} görevini kaldır | ✗ |
| M047 | 394 | AddProjectModal | TouchableOpacity `onPress` | Proje oluştur | K |
| M048 | 704 | PlannerScreen | TouchableOpacity `onPress` | Yeni proje | ✗ |
| M049 | 722 | PlannerScreen | TouchableOpacity `onPress` | Geri | ✗ |
| M050 | 760 | PlannerScreen | ProjectCard `onToggle` | (yazısız) | K |
| M051 | 775 | PlannerScreen | AddProjectModal `onClose, onAdd, onCrisis` | (yazısız) | K |

### app/privacy.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M052 | 54 | Button | AnimatedTouchableOpacity `onPress` | `title` | K |
| M053 | 93 | Choice | Switch `onValueChange` | `title` | K |
| M054 | 136 | PrivacyScreen | pencere `dialog.alert` | Hata / Veri dışa aktarılamadı | K |
| M055 | 154 | PrivacyScreen | pencere `dialog.alert` | Başarılı / Verilerin dışa aktarıldı ve paylaşıma hazır | K |
| M056 | 161 | PrivacyScreen | pencere `dialog.alert` | Hata / Veri dışa aktarılamadı | K |
| M057 | 166 | PrivacyScreen | pencere `dialog.alert` | Hata / Veri dışa aktarılamadı | K |
| M058 | 174 | PrivacyScreen | pencere `dialog.alert` | Hata / Hesap silinemedi | K |
| M059 | 178 | PrivacyScreen | pencere `dialog.confirm` | Hesabı Sil / Hesabını silmek istediğinden emin misin? Bu işlem geri alınamaz. Tüm verilerin kalıcı olarak silinecek. / Sil / İptal | K |
| M060 | 198 | PrivacyScreen | pencere `dialog.alert` | Başarılı / Hesabın silindi | K |
| M061 | 208 | PrivacyScreen | pencere `dialog.alert` | Hata / Hesap silinemedi | K |
| M062 | 219 | PrivacyScreen | TouchableOpacity `onPress` | Geri | ✗ |
| M063 | 252 | PrivacyScreen | Choice `onChange` | Yapay zekâ ile kişisel plan / Sana özel adımlar için yazdığın metin OpenAI'ye gönderilir. Bir adımda takılırsan o adım ve seçtiğin neden de gönderilir. Adın ve e-posta adresin gönderilmez. İzin vermezsen Minito hazır, genel adımlarla çalışır. | K |
| M064 | 258 | PrivacyScreen | Choice `onChange` | Minito'yu geliştirmeye yardım et / Gerçekten işe yarayıp yaramadığını görmek için ilk adımı ya da bir odak oturumunu bitirmen gibi birkaç anı sayarız. Yazdıkların ve ne kadar odaklandığın bu sayıma hiç girmez. | ✗ |
| M065 | 278 | PrivacyScreen | Button `onPress` | Verileri Dışa Aktar | K |
| M066 | 294 | PrivacyScreen | Button `onPress` | Hesabı Sil | ✗ |
| M067 | 307 | PrivacyScreen | Button `onPress` | Çıkış Yap | ✗ |

### app/settings.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M068 | 59 | SettingRow | TouchableOpacity `onPress` | (yazısız) | K |
| M069 | 110 | SettingsScreen | pencere `dialog.confirm` | İptal | K |
| M070 | 135 | SettingsScreen | TouchableOpacity `onPress` | Geri | ✗ |
| M071 | 163 | SettingsScreen | TouchableOpacity `onPress` | (yazısız) | K |
| M072 | 189 | SettingsScreen | Switch `onValueChange` | Titreşim | K |
| M073 | 205 | SettingsScreen | Switch `onValueChange` | Bitiş sesi | K |
| M074 | 222 | SettingsScreen | Switch `onValueChange` | Süre bitince haber ver | K |
| M075 | 232 | SettingsScreen | SettingRow `onPress` | Tam vaktinde gelmesine izin ver | K |
| M076 | 242 | SettingsScreen | SettingRow `onPress` | Gizlilik ve veri | ✗ |
| M077 | 248 | SettingsScreen | SettingRow `onPress` | Gizlilik politikası | ✗ |
| M078 | 255 | SettingsScreen | SettingRow `onPress` | Kullanım koşulları | ✗ |
| M079 | 262 | SettingsScreen | SettingRow `onPress` | Yardım ve SSS | ✗ |
| M080 | 273 | SettingsScreen | SettingRow `onPress` | Hesap oluştur | ✗ |
| M081 | 279 | SettingsScreen | SettingRow `onPress` | Çıkış yap | ✗ |
| M082 | 290 | SettingsScreen | TouchableOpacity `onLongPress` | Minito v{{version}} | K |

### app/sounds.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M083 | 23 | SoundsScreen | TouchableOpacity `onPress` | Geri | ✗ |

### app/stats.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M084 | 103 | AnalyticsScreen | TouchableOpacity `onPress` | Geri | ✗ |

### app/success.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M085 | 77 | SuccessScreen | TouchableOpacity `onPress` | `params.example ? 'success.writeOwn' : 'success.breakAnother'` | K |

### app/timer.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M086 | 160 | TimerScreen | SessionComplete `onTaskDone, onMore, onLater` | `title` | ✗ |
| M087 | 181 | TimerScreen | FocusTimer `onClock, onEnd, onCancel` | `title` | ✗ |

### src/components/ConfettiAnimation.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M088 | 69 | ConfettiAnimation | ConfettiCannon `onAnimationEnd` | (yazısız) | K |
| M089 | 85 | ConfettiAnimation | ConfettiCannon `onAnimationEnd` | (yazısız) | K |

### src/components/FocusCard.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M090 | 112 | FocusCard | TouchableOpacity `onPress` | Sayacı gizle / Bu adıma sayaç ekle | ✗ |
| M091 | 151 | FocusCard | TouchableOpacity `onPress` | Geri | K |
| M092 | 162 | FocusCard | AnimatedTouchableOpacity `onPress` | YAPTIM / İleri | ✗ |

### src/components/InlineTimer.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M093 | 244 | InlineTimer | TouchableOpacity `onPress` | Sıfırla | ✗ |
| M094 | 262 | InlineTimer | DurationWheels `onChange, onTurning` | (yazısız) | K |
| M095 | 270 | InlineTimer | TouchableOpacity `onPress` | Tamam | ✗ |
| M096 | 293 | InlineTimer | TouchableOpacity `onPress` | Ayarla | K |
| M097 | 325 | InlineTimer | AnimatedTouchable `onPress` | Alarmı durdur | ✗ |
| M098 | 337 | InlineTimer | TouchableOpacity `onPress` | Bir dakika çıkar | ✗ |
| M099 | 347 | InlineTimer | AnimatedTouchable `onPress` | Duraklat / Devam et / Başla | ✗ |
| M100 | 368 | InlineTimer | TouchableOpacity `onPress` | Bir dakika ekle | ✗ |

### src/components/PanicKit.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M101 | 33 | PanicKit | TouchableOpacity `onPress` | Ara: {{number}} | K |

### src/components/TaskInput.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M102 | 95 | TaskInput | TextInput `onChangeText` | `inputPlaceholder` / Neyi erteliyorsun? | ✗ |
| M103 | 129 | TaskInput | AnimatedTouchableOpacity `onPress` | Minito'luyor... / Minito'la! | K |

### src/components/audio/FloatingAudioButton.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M104 | 82 | FloatingAudioButton | TouchableOpacity `onPress, onLongPress` | Odak Sesleri | ✗ |
| M105 | 93 | FloatingAudioButton | SoundArt `onScreen` | (yazısız) | K |
| M106 | 106 | FloatingAudioButton | BottomSheet `onClose` | Odak Sesleri | K |
| M107 | 107 | FloatingAudioButton | SoundList `onScreen` | (yazısız) | K |

### src/components/audio/SoundList.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M108 | 28 | SoundList | TouchableOpacity `onPress` | ``audio.tracks.${track.id}.name`` | ✗ |
| M109 | 41 | SoundList | SoundArt `onScreen` | (yazısız) | K |

### src/components/feedback/Dialog.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M110 | 78 | DialogProvider | Modal `onRequestClose` | Tamam | K |
| M111 | 111 | DialogProvider | TouchableOpacity `onPress` | `open.cancelLabel` | ✗ |
| M112 | 124 | DialogProvider | TouchableOpacity `onPress` | Tamam | ✗ |

### src/components/feedback/EmptyState.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M113 | 37 | EmptyState | TouchableOpacity `onPress` | (yazısız) | ✗ |

### src/components/feedback/RouteErrorBoundary.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M114 | 35 | RouteErrorBoundary | TouchableOpacity `onPress` | (yazısız) | ✗ |

### src/components/layout/BottomSheet.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M115 | 87 | BottomSheet | Pressable `onPress` | Kapat | K |

### src/components/layout/HeaderUserWidget.tsx

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M116 | 35 | HeaderUserWidget | AnimatedTouchableOpacity `onPress` | (yazısız) | K |

### src/components/planner/ProjectCard.tsx

Kullanan ekran: planner

| No | Satır | Bileşen | Öğe | Yazı | Durum |
|---|---|---|---|---|---|
| M117 | 97 | TaskItem | TouchableOpacity `onPress` | `task.title` | ✗ |
| M118 | 112 | TaskItem | TouchableOpacity `onPress` | {{title}} için odak oturumu başlat | K |
| M119 | 134 | TaskItem | TouchableOpacity `onPress` | {{title}} için odak oturumu başlat | K |
| M120 | 166 | NextStepPreview | TouchableOpacity `onPress` | {{title}} için odak oturumu başlat | K |
| M121 | 204 | AddTaskRow | TextInput `onChangeText, onSubmitEditing` | Yeni görev ekle… / Alt görev ekle | ✗ |
| M122 | 217 | AddTaskRow | TouchableOpacity `onPress` | Alt görev ekle | ✗ |
| M123 | 265 | ProjectCard | pencere `dialog.confirm` | Bu proje silinsin mi? / “{{title}}” ve adımları tüm cihazlarından silinsin mi? / Sil / İptal | ✗ |
| M124 | 323 | ProjectCard | AnimatedTouchableOpacity `onPress, onLongPress` | `project.title` | ✗ |
| M125 | 356 | ProjectCard | NextStepPreview `onStartFocus` | (yazısız) | K |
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

Kod okunarak bulundu, uygulama çalıştırılmadı. Açık kalanlar, önem sırasıyla:

| No | Önem | Sorun | Yer |
|---|---|---|---|
| M023 | Düşük | "Tekrar dene" başarılı olsa da çevrimdışı şeridi kalıyor. "AI servisi" yazıyor, başka yerlerde "yapay zekâ". Dokunma alanı küçük. | `app/index.tsx:244`, `tr.json:353` |
| M021 | Düşük | Görünen yazı "Planlarımı sakla", ekran okuyucu etiketi "Hesap oluştur". Çift dokunuş ekranı iki kez açabilir. Yükseklik 38,5. | `app/index.tsx:347` |
| M010 | Düşük | Çift dokunuş odak ekranını iki kez açabilir. Aynı şeye "görev" ve "plan" deniyor (EN'de de karışık). | `app/history.tsx:54` |
| M016 | Düşük | "Hata / Tamam" penceresinde "Tamam" oturumu kapatıyor; düğme bunu söylemiyor. | `app/index.tsx:231` |
| M024 | Düşük | "İptal / Şimdi değil" düğmesinin rolü yok; iki düğme de 48'den küçük. | `DisplayNameEditor.tsx:68` |
| M011 | Düşük | Aynı "Tekrar dene" EN'de "Retry" ve "Try again"; TR'de "yeniden dene" de geçiyor. | `en.json`, `tr.json` |
| M002, M004, M008, M012, M019, M020 | Düşük | Dokunma alanı 48'in altında (yaklaşık 26–46). | ilgili satırlar |

- `rem` 14 olarak derleniyor (NativeWind varsayılanı): `h-11` 38,5, `h-10` 35 eder.
- Listede satırı olmayan öğe: `app/history.tsx:91`, boş ekrandaki "Tekrar dene". Bileşenin kendisi M113'te.

**Düzeltildi (27 Aralık 2026).** Testte ya da kodda doğrulandı, cihazda henüz görülmedi:

- **M022:** Menü düğmesinin adı ve rolü var, dokunma alanı 52.
- **M196 (yeni):** Odak ekranına kapatma düğmesi eklendi; iOS'ta çıkış yolu yoktu.
- **M025:** Silinen görevin kayıtlı oturumu ve hatırlatması da siliniyor. Kart çift dokunuşta ekranı bir kez açıyor.
- **M005:** Plan, düğmeye basılınca kaydediliyor. "Hareketi azalt" açıkken konfeti yok.
- **M007:** Sayaç işlerken ya da duraklatılmışken gizleme düğmesi çıkmıyor. "Hareketi azalt" açıkken durağan kutlama görünüyor. Ok "Önceki adım" diye okunuyor.
- **M014, M197 (yeni):** Yenileme başarısızsa listenin üstünde söyleniyor, sayfalama sürüyor.
- **M013:** Geri dönünce yüklü kayıt sayısı korunuyor.
- **M015:** Yazılan iş silinmiyor.
- **M017:** Yazı ne yapılacağını söylüyor. Oturumu yenilenemeyen misafir hazır adımlarla başlıyor.
- **M003:** Ekrandan çıkılmışsa uygulama bir daha geri gitmiyor.

### M026–M050 (27 Aralık 2026)

Kod okunarak bulundu, uygulama çalıştırılmadı. Açık kalanlar, önem sırasıyla:

| No | Önem | Sorun | Yer |
|---|---|---|---|
| M033 | Düşük | Şifre sıfırlamadan dönünce yazılan e-posta siliniyor. Özellik şu an kapalı; açılmadan düzeltilmeli. | `app/login.tsx:17` |
| M043 | Düşük | Aynı şeye "görev", "alt görev" ve "adım" deniyor. Öneri satırı yaklaşık 36. | `app/planner.tsx:303` |
| M048 | Düşük | Gri yazı devre dışı gibi duruyor, kontrastı 4,5'in altında. Yükseklik yaklaşık 44. | `app/planner.tsx:703` |
| M038 | Düşük | Proje adı kutusunun ekran okuyucu etiketi yok; klavyedeki "ileri" bir yere götürmüyor. | `app/planner.tsx:226` |
| M030 | Düşük | Ekranda görev varken yenileme başarısız olursa ana ekran bunu söylemiyor. | `TaskHistoryList.tsx:144` |
| M027, M039, M045, M046, M049 | Düşük | Dokunma alanı 48'in altında (32–46). | ilgili satırlar |

- Listede satırı olmayan öğe: `app/planner.tsx:753`, boş ekrandaki "Proje ekle". Aynı işe "Proje ekle", "Yeni proje" ve "Proje oluştur" deniyor.
- iOS'ta denenecek: yeni proje penceresinde kriz algılanınca panik ekranı açılıyor mu? Pencere kapanırken açılmaya çalışıyor (`app/planner.tsx:162`).

**Düzeltildi (27 Aralık 2026).** Testte ya da kodda doğrulandı, cihazda henüz görülmedi:

- **M050:** Kartı yalnızca üst kısmı açıp kapatıyor; içindeki düğmeler ayrı. Yazılan alt görev kart kapansa da duruyor.
- **M036, M037:** Pencere kapanınca yazılanlar ve gelen öneriler korunuyor, yeniden açılınca kaldığı yerden sürüyor. Hazırlanmakta olan öneri ise kapatınca düşüyor.
- **M044, M047:** Kutuda kalan alt görev de projeye ekleniyor. Kutunun ekran okuyucu etiketi var.
- **M041, M042:** "Şimdi değil" kaydedilmiyor, sonra yeniden sorulabiliyor. Düğmeler 48.
- **M028:** Odak ya da sayaç ekranındaki kişinin üstüne yeni plan açılmıyor; plan listede bekliyor, kaydedilemediyse yazı kutuda kalıyor. Çift dokunuş iki plan istemiyor. EN'de tekil sayı düzgün.
- **M031:** Hatırlatma kurulamaz ya da kaldırılamazsa nedeni söyleniyor. "Kaldır" 48.
- **M026:** Geri getirilemeyecek bir plan ya da kurulu hatırlatma varsa önce soruyor. Alan 48.
- **M030 (kısmen):** Satırlar ve "Tümünü gör" ekranı bir kez açıyor. "Tekrar dene" rolünü ve yüklendiğini söylüyor. Kalanı yukarıda.
- **M034:** Yazılmaya başlanan giriş formu açık kalıyor.
- **M035:** Çıkış düğmesi 48.

### M051–M075 (27 Aralık 2026)

Kod okunarak bulundu, uygulama çalıştırılmadı. Açık kalanlar, önem sırasıyla:

| No | Önem | Sorun | Yer |
|---|---|---|---|
| M066 | Düşük | Hesap silinirken "Çıkış Yap", "Verileri Dışa Aktar" ve "Geri" açık kalıyor. | `app/privacy.tsx:294` |
| M064 | Düşük | Kapatma kaydedilemezse anahtar kapalı görünürken sayım sürüyor. | `preferencesStore.ts:55` |
| M067 | Düşük | Çevrimdışı çıkış başarısız olunca kurulu hatırlatma yine de siliniyor. Aynı düğme burada "Çıkış Yap", Ayarlar'da "Çıkış yap". | `AuthContext.tsx:134` |
| M062, M070 | Düşük | Geri düğmeleri 48'in altında (38,5 ve 44). | ilgili satırlar |

- Üretimde bakılacak: temizlik işleri (`cron.schedule`, RUNBOOK) kurulu mu? Gizlilik notundaki süreler (sayaçlar için yaklaşık bir gün, istek kaydı için 90 gün) buna bağlı. `AI_PROVIDER` "gemini" ise metin OpenAI'ye değil Google'a gider; izin yazısı yalnızca OpenAI diyor.
- Sonraki bölümde bakılacak: Ayarlar'daki satırlar `push` ile açılıyor, çift dokunuş ekranı iki kez açabilir.
- Cihazda bakılacak: hesap silindikten sonra pencere ile giriş ekranının sırası; ilk bildirim izninden sonra anahtarın açık kalması.

**Düzeltildi (27 Aralık 2026).** Testte ya da kodda doğrulandı, cihazda henüz görülmedi:

- **M061:** Silme yanıtı gelmezse hesabın gerçekten silinip silinmediği soruluyor; silindiyse iş tamamlanıyor. Çıkış yarım kaldıysa ya da silindiği doğrulanamadıysa ekran bunu söylüyor.
- **M065:** Dışa aktarılan dosya hesapla birlikte, yoksa bir saatten eskiyse sonraki açılışta ya da dışa aktarmada siliniyor. Telefondaki odak geçmişi ve izin yanıtı da dosyada.
- **M055, M060:** Paylaşımdan sonra "Başarılı" denmiyor. Koddaki İngilizce yedek yazılar kalktı.
- **M063:** Seçim kaydedilemezse anahtar geçerli olan duruma dönüyor ve bunu söylüyor.
- **M071:** Dokunma alanı yaklaşık 48; ekran okuyucu "Türkçe" ve "English" diyor.
- **Gizlilik notu (satırı yok):** Plan isteklerinin kaydında hazırlanan adımların da durduğunu ve kaydın 90 güne kadar kaldığını söylüyor.

### M076–M100 (27 Aralık 2026)

Kod okunarak bulundu, uygulama çalıştırılmadı. Açık kalanlar, önem sırasıyla:

| No | Önem | Sorun | Yer |
|---|---|---|---|
| M086, M087, M092 | Düşük | Oturum ya da biten plan içgörülere yazılamazsa söylenmiyor. | `sessionStore.ts`, `recordFocusSession` |
| M086, M087 | Düşük | "Görev tamamlandı", "Sonra devam ederim" ve ilk dakikadaki X kilitsiz; hızlı çift dokunuş planlayıcıdan da çıkarabilir (cihazda doğrulanmalı). | `app/timer.tsx`, `leave` |
| M092 | Düşük | "İleri" bir kare sonra kilitleniyor; uygulama o an takılırsa iki dokunuş iki adım atlatabilir (cihazda doğrulanmalı). | `app/focus.tsx`, `handleNext` |
| M087 | Düşük | Telefonun saati oturum sırasında geri alınırsa X, çalışılan süreyi sormadan atıyor. | `FocusTimer.tsx`, `askToLeave` |
| M077, M078, M079 | Düşük | Sayfa açılamazsa kişi hiçbir şey görmüyor. | `links.ts`, `openSitePage` |
| M076, M080 | Düşük | Çift dokunuş ekranı iki kez açabilir. M076'da satır "Gizlilik ve veri", ekran "Gizlilik ve Veri". | `app/settings.tsx` |
| M081 | Düşük | Çıkış sürerken satır kilitli ama görünüşü değişmiyor. "Çıkış yap" ve "Çıkış Yap" karışık. | `app/settings.tsx`, `SettingRow` |
| M098, M100 | Düşük | Kapalı düğme etkin görünüyor: bir dakika ya da daha azı kalınca "−". 59:59'da "+" titriyor ama bir şey yapmıyor. | `InlineTimer.tsx` |
| M090 | Düşük | Düğmede "sayaç", açılan kutuda "Zamanlayıcı". | `focus.addTimer`, `timer.title` |
| M083, M084, M093, M095, M097 | Düşük | Dokunma alanı 48'in biraz altında (44–46; M098, M099 ve M100 de 46). | ilgili satırlar |

- Cihazda bakılacak: alarm çalarken adım değiştirme ve uygulamadan çıkma; çarklar dönerken "Tamam".

**Düzeltildi (27 Aralık 2026).** Testte doğrulandı, cihazda henüz görülmedi:

- **M099:** Adım sayacı plan ya da uygulama kapansa da sürüyor, geri dönünce kaldığı yerden devam ediyor. "Süre bitince haber ver" açıksa başka uygulamadayken bildirim geliyor. Adım değişince, plan bitince ya da kaldırılınca, başka plan açılınca susuyor. Kalan: düğmeler 46.
- **M096, M098, M100:** Duraklatılmış sayaç, süresi değiştirilince de duraklatılmış kalıyor; gizleme düğmesi çıkmıyor. Çarkta 0 seçilirse önceki süre korunuyor.
- **M087:** Kişinin kendi duraklattığı oturumda X'ten sonra Android geri tuşu yalnızca soruyu kapatıyor, oturum duraklatılmış kalıyor. Ekrandaki "Devam et" yazdığı gibi devam ettiriyor.

- Cihazda bakılacak: adım sayacı işlerken uygulamayı kapatma, bildirimin gelmesi ve planı yeniden açma.

### M101–M125 (27 Aralık 2026)

Kod okunarak bulundu, uygulama çalıştırılmadı. Açık kalanlar, önem sırasıyla:

| No | Önem | Sorun | Yer |
|---|---|---|---|
| M114 | Düşük | Hata tekrarlarsa "Tekrar dene"den başka düğme yok; iOS'ta odak, panik ve sayaç ekranından çıkılamaz. Hata bildirimi kapalı olsa da "Hata raporlandı" diyor. | `RouteErrorBoundary.tsx:18` |
| M117 | Düşük | Görev işaretlenince telefon iki kez titriyor. Dokunma alanı 36. | `ProjectCard.tsx:87`, `ProjectContext.tsx:182` |
| M124 | Düşük | Ekran okuyucu projenin yüzdesini söylemiyor. | `ProjectCard.tsx:337` |
| M104 | Düşük | Ekran okuyucu ses düğmesinde sesin çaldığını söylemiyor. | `FloatingAudioButton.tsx`, `accessibilityLabel` |
| M108 | Düşük | Ekran okuyucu ses açıklamasını ("kulaklıkla") okumuyor. Aynı şeye "ses" ve "ambiyans" deniyor. | `SoundList.tsx:37` |
| M123 | Düşük | Silme penceresi "adımları", kart "Alt görevler" diyor (M043 ile aynı). | `planner.deleteMessage` |
| M102 | Düşük | "örn:" yerine "örn." olmalı; `planner.projectNamePlaceholder` da öyle. | `tr.json:18` |
| M111, M112, M113, M114, M121, M122 | Düşük | Dokunma alanı 48'in altında (40–44). | ilgili satırlar |

- `hitSlop` Android'de üst bileşenin dışına da taşıyor (React Native 0.86 kaynağında bakıldı), yeter ki üstte `overflow: hidden` olmasın. M116 (52) ve M119 (48) bu yüzden K.
- M170 denetlenirken bakılacak: yapay zekâ izni sorusunu Android geri tuşuyla geçmek "Hazır adımlar" diye kaydediliyor, bir daha sorulmuyor (`useAiConsent.ts:22`).
- Cihazda bakılacak: ses düğmesi planlayıcıda son kartın oynat düğmesini örtüyor mu; 400 karakterden sonra çıkan sayaç son satırın üstüne biniyor mu; TalkBack alttan açılan pencerenin arkasına geçebiliyor mu.

**Düzeltildi (27 Aralık 2026).** Testte ya da kodda doğrulandı, cihazda henüz görülmedi:

- **M101:** Arama açılamazsa düğmenin altında numarayı başka bir telefondan arayabileceği yazıyor; ekran okuyucu da söylüyor.
- **M110:** Ortak pencerede yazı kaydırılıyor, düğmeler hep ekranda. Düğmeler yan yana sığmazsa alt alta geçiyor.
- **M104, M198 (yeni):** iOS'ta odak ekranı ses düğmesini kendi içinde de çiziyor.
- **M118:** Alt görev satırları en az 48 yüksekliğinde.

- Cihazda bakılacak: en büyük yazı boyutunda yapay zekâ izni; iPhone'da odak ekranındaki ses düğmesi ve listesi; planlayıcıda açık kartın yeni aralıkları.
