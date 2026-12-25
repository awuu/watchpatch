<div align="center">

<img src="../src/shared/icon.png" width="96" alt="">

# WatchPatch

**Dodaje czas do końca do każdego paska postępu na ekranie.**<br>
Daje znać, gdy zadanie się skończy, utknie albo jego pasek zniknie. Na komputerze i w telefonie.

[English](../README.md) · **Polski** · [中文](README.zh.md) · [Русский](README.ru.md)

[**Pobierz na Windowsa**](https://github.com/awuu/watchpatch/releases/latest/download/WatchPatch-Setup.exe)

<img src="demo.gif" width="704" alt="WatchPatch">

</div>

Część instalatorów, eksportów i okien kopiowania pokazuje pasek, ale nie mówi, ile zostało. WatchPatch patrzy na sam pasek, więc działa z dowolnym programem.

## Jak używać

<table>
<tr><td width="50%"><img src="select.png" alt=""></td><td width="50%"><img src="watching-light.png" alt=""></td></tr>
<tr><td><b>1. Naciśnij <kbd>Win</kbd> + <kbd>Alt</kbd> + <kbd>P</kbd> i zaznacz pasek</b><br>Cały, razem z końcem. <kbd>Esc</kbd> anuluje.</td><td><b>2. Zajmij się czymś innym</b><br>Pigułka pokazuje, ile zostało. Możesz ją przeciągnąć w dowolne miejsce.</td></tr>
</table>

## Mówi, co się dzieje

<img src="states-pl.png" alt="">

Skończone, utknęło i zniknęło to trzy różne rzeczy. Gdy odczyt nie jest pewny, WatchPatch nie zgaduje procentu.

## W telefonie

Instalujesz grę i chcesz wyjść z pokoju? Włącz **Panel na telefon** i zeskanuj kod. Telefon musi być w tej samej sieci Wi-Fi. Zobaczysz procent, czas i podgląd paska. Panel jest domyślnie wyłączony, niczym nie steruje, a każde włączenie tworzy nowy tajny link. Jeśli Windows zapyta o zaporę, zezwól na dostęp w sieciach prywatnych.

<img src="phone.png" width="640" alt="">

## Ustawienia

Cztery języki, własny skrót i tryb jasny lub ciemny. Domyślnie aplikacja czeka obok zegara. Po wyłączeniu opcji „Działaj w tle” zamknięcie okna ją kończy, a uruchomisz ją, wpisując „WatchPatch” w menu Start.

<p><img src="welcome.png" width="32%" alt=""> <img src="home-light.png" width="32%" alt=""> <img src="home-dark.png" width="32%" alt=""></p>

## Instalacja

- [`WatchPatch-Setup.exe`](https://github.com/awuu/watchpatch/releases/latest/download/WatchPatch-Setup.exe): instalator, pyta o język i dodaje program do menu Start.
- [`WatchPatch.exe`](https://github.com/awuu/watchpatch/releases/latest/download/WatchPatch.exe): wersja bez instalacji.

Pliki nie mają płatnego podpisu, więc Windows może pokazać ostrzeżenie. Wybierz **Więcej informacji → Uruchom mimo to**.

## Prywatność

Obraz jest tylko w pamięci i nic nie trafia do internetu. Jedyny wyjątek to panel na telefon: gdy go włączysz, zaznaczony fragment widzą telefony w sieci domowej, które mają link. Połączenie to zwykłe HTTP, więc używaj go w zaufanej sieci.

Dokładność odczytu, opis algorytmu i ograniczenia są w [README po angielsku](../README.md).
