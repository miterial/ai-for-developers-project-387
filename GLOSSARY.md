# MeetMe

A shared call calendar: the **Calendar owner** publishes **Meeting types**, and a
**Guest** books a free **Slot** without an account.

## Language

**Call calendar**:
The product itself, «Календарь звонков» in the Russian assignment text. It holds
**Meeting types**; the word names neither a **Meeting** nor a **Booking**.
_Avoid_: using "call" for anything a guest books

**Calendar owner**:
The person whose calendar is booked and who defines its **Meeting types**.
_Avoid_: host, owner, admin

**Meeting type**:
A reusable description of a bookable meeting — name, description and duration — that
the **Calendar owner** publishes.
_Avoid_: event type, call type, service, appointment type

**Slot**:
A concrete time interval on the **Calendar owner**'s calendar that one **Meeting type**
can occupy.
_Avoid_: timeslot, time window, availability

**Meeting**:
A conversation between a **Guest** and the **Calendar owner**, described by one
**Meeting type** and held at the time of its **Booking**.
_Avoid_: appointment, call, event, session

**Booking**:
The record that reserves a **Slot** for a **Meeting**.
_Avoid_: reservation, appointment, entry

**Guest**:
A person who books a **Slot** without an account.
_Avoid_: user, client, customer, visitor
