<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class NotificationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'titre'      => $this->titre,
            'message'    => $this->message,
            'type'       => $this->type,
            'lu'         => (bool) $this->lu,
            'created_at' => optional($this->created_at)->diffForHumans(),
        ];
    }
}
